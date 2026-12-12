import type { PlanoSemana, PontosEstrategicosCollection, SetorDoPlano } from '../api/types'

export type PontoVencido = {
  id: number
  nome: string
  endereco: string | null
  cdSetor: string
  diasSemVistoria: number | null
}

/**
 * Pontos vencidos do plano com o endereço do GET /pontos-estrategicos, cruzado pelo id. O setor vem
 * do próprio plano, então cada ponto cai na equipe certa mesmo sem o /pontos-estrategicos; sem ele,
 * o endereço fica null.
 *
 * Exemplo: `cruzarPontosVencidos(plano, null)[0].endereco` devolve `null`
 */
export function cruzarPontosVencidos(
  plano: PlanoSemana,
  pontos: PontosEstrategicosCollection | null,
): PontoVencido[] {
  const enderecoPorId = new Map(
    (pontos?.features ?? []).map(({ properties }) => [properties.id, properties.endereco]),
  )
  return plano.pontos_estrategicos_vencidos.map(({ id, nome, cd_setor, dias_sem_vistoria }) => ({
    id,
    nome,
    endereco: enderecoPorId.get(id) ?? null,
    cdSetor: cd_setor,
    diasSemVistoria: dias_sem_vistoria,
  }))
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
 * Pontos vencidos que ficam nos setores de uma equipe.
 *
 * Exemplo: `pontosDaEquipe(plano, 1, cruzarPontosVencidos(plano, pontos)).length` devolve `2`
 */
export function pontosDaEquipe(
  plano: PlanoSemana,
  equipe: number,
  pontos: PontoVencido[],
): PontoVencido[] {
  const setores = new Set(setoresDaEquipe(plano, equipe).map(({ cd_setor }) => cd_setor))
  return pontos.filter(({ cdSetor }) => setores.has(cdSetor))
}
