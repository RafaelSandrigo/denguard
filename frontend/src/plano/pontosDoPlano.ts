import type { PlanoSemana, PontosEstrategicosCollection, SetorDoPlano } from '../api/types'

export type PontoVencido = {
  id: number
  nome: string
  endereco: string | null
  cdSetor: string
  diasSemVistoria: number | null
}

export type PontosDoPlano = { localizados: PontoVencido[]; aConfirmar: number }

/**
 * Cruza os pontos vencidos do plano com o GET /pontos-estrategicos pelo id, para saber o setor e o
 * endereço de cada um. O que não tiver correspondência (ou setor) entra só na contagem `aConfirmar`,
 * sem nome nem endereço.
 *
 * Exemplo: `cruzarPontosVencidos(plano, pontos).aConfirmar` devolve `0`
 */
export function cruzarPontosVencidos(
  plano: PlanoSemana,
  pontos: PontosEstrategicosCollection | null,
): PontosDoPlano {
  const porId = new Map(
    (pontos?.features ?? []).map(({ properties }) => [properties.id, properties]),
  )
  const localizados: PontoVencido[] = []
  for (const vencido of plano.pontos_estrategicos_vencidos) {
    const ponto = porId.get(vencido.id)
    if (!ponto?.cd_setor) continue
    localizados.push({
      id: vencido.id,
      nome: vencido.nome,
      endereco: ponto.endereco,
      cdSetor: ponto.cd_setor,
      diasSemVistoria: vencido.dias_sem_vistoria,
    })
  }
  return { localizados, aConfirmar: plano.pontos_estrategicos_vencidos.length - localizados.length }
}

/**
 * Setores de uma equipe do plano, do mais prioritário ao menos prioritário.
 *
 * Exemplo: `setoresDaEquipe(plano, 1)[0].rotulo` devolve `'Jd Alvorada'`
 */
export function setoresDaEquipe(plano: PlanoSemana, equipe: number): SetorDoPlano[] {
  const encontrada = plano.equipes.find((item) => item.equipe === equipe)
  if (!encontrada) {
    const existentes = plano.equipes.map((item) => item.equipe).join(', ')
    throw new RangeError(`equipe ${equipe} não está no plano; esperado uma de: ${existentes}`)
  }
  return [...encontrada.setores].sort((a, b) => b.prioridade - a.prioridade)
}

/**
 * Pontos vencidos localizados que ficam nos setores de uma equipe.
 *
 * Exemplo: `pontosDaEquipe(plano, 1, cruzados.localizados).length` devolve `2`
 */
export function pontosDaEquipe(
  plano: PlanoSemana,
  equipe: number,
  localizados: PontoVencido[],
): PontoVencido[] {
  const setores = new Set(setoresDaEquipe(plano, equipe).map(({ cd_setor }) => cd_setor))
  return localizados.filter(({ cdSetor }) => setores.has(cdSetor))
}
