import type {
  Alerta,
  PlanoSemana,
  PontosEstrategicosCollection,
  SetoresCollection,
  SetorDoPlano,
  Urgencia,
} from '../api/types'
import { motivosDoSetor } from '../painel/diagnostico'

const URGENCIA_POR_NIVEL: Record<number, Urgencia> = {
  1: 'baixa',
  2: 'moderada',
  3: 'alta',
  4: 'critica',
}

export type FontesPlano = {
  setores: SetoresCollection
  alerta: Alerta
  pontos: PontosEstrategicosCollection
}

/**
 * Imita o GET /plano-semana do CONTRATO_API.md: setores em ordem de ranking, distribuídos em
 * round-robin entre as equipes. Só existe enquanto o backend não implementa o endpoint.
 *
 * Exemplo: `montarPlanoSemana(fontes, 4, 3).equipes[0].setores[0].cd_setor`
 */
export function montarPlanoSemana(
  fontes: FontesPlano,
  equipes: number,
  setoresPorEquipe: number,
): PlanoSemana {
  if (equipes < 1 || setoresPorEquipe < 1) {
    throw new RangeError(
      `equipes=${equipes} e setores_por_equipe=${setoresPorEquipe}; esperado 1 ou mais`,
    )
  }
  const { setores, alerta, pontos } = fontes
  const ordenados = setores.features
    .map(({ properties }) => properties)
    .sort((a, b) => a.ranking - b.ranking)
  const escolhidos = ordenados.slice(0, equipes * setoresPorEquipe)
  return {
    data_referencia: setores.data_referencia,
    alerta: { nivel: alerta.nivel, tendencia: alerta.tendencia },
    urgencia: URGENCIA_POR_NIVEL[alerta.nivel],
    equipes: Array.from({ length: equipes }, (_, indice) => ({
      equipe: indice + 1,
      setores: escolhidos
        .filter((_, posicao) => posicao % equipes === indice)
        .map(paraSetorDoPlano),
    })),
    pontos_estrategicos_vencidos: pontos.features
      .filter(({ properties }) => properties.vencido)
      .map(({ properties: { id, nome, dias_sem_vistoria } }) => ({ id, nome, dias_sem_vistoria })),
    denuncias_pendentes: ordenados.reduce((soma, setor) => soma + setor.denuncias_pendentes, 0),
  }
}

function paraSetorDoPlano(
  setor: SetoresCollection['features'][number]['properties'],
): SetorDoPlano {
  const { cd_setor, rotulo, prioridade } = setor
  return { cd_setor, rotulo, prioridade, motivos: motivosDoSetor(setor) }
}
