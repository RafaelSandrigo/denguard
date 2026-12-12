import type { Geometry, Position } from 'geojson'
import { type Coordenada, distanciaMetros } from '../agente/geo'
import type {
  Alerta,
  PlanoSemana,
  PontosEstrategicosCollection,
  PontoVencidoDoPlano,
  SetoresCollection,
  SetorDoPlano,
  SetorProps,
  Urgencia,
} from '../api/types'

const URGENCIA_POR_NIVEL: Record<number, Urgencia> = {
  1: 'baixa',
  2: 'moderada',
  3: 'alta',
  4: 'critica',
}
// Fixo no config/denguard.php da API; só para exibição.
const AGENTES_POR_EQUIPE = 5

export type FontesPlano = {
  setores: SetoresCollection
  alerta: Alerta
  pontos: PontosEstrategicosCollection
}

type Candidato = { setor: SetorProps; ponto: Coordenada }

/**
 * Imita o GET /plano-semana do CONTRATO_API.md: os `equipes × setoresPorEquipe` primeiros do
 * ranking, divididos por proximidade (o melhor setor livre é a semente e leva os vizinhos mais
 * perto). Só existe para o `?mock`, o plano B da gravação.
 *
 * Exemplo: `montarPlanoSemana(fontes, 4, 4).equipes[0].setores[0].cd_setor`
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
  const { setores, alerta } = fontes
  const escolhidos = escolherSetores(setores, equipes * setoresPorEquipe)
  const codigos = new Set(escolhidos.map(({ setor }) => setor.cd_setor))
  return {
    data_referencia: setores.data_referencia,
    semana: alerta.se,
    agentes_por_equipe: AGENTES_POR_EQUIPE,
    alerta: { nivel: alerta.nivel, tendencia: alerta.tendencia },
    urgencia: URGENCIA_POR_NIVEL[alerta.nivel],
    equipes: dividirPorProximidade(escolhidos, setoresPorEquipe).map((grupo, indice) => ({
      equipe: indice + 1,
      setores: grupo.map(paraSetorDoPlano),
    })),
    pontos_estrategicos_vencidos: pesVencidos(fontes.pontos, codigos),
    denuncias_pendentes: escolhidos.reduce(
      (soma, { setor }) => soma + setor.denuncias_pendentes,
      0,
    ),
  }
}

function escolherSetores(setores: SetoresCollection, quantidade: number): Candidato[] {
  return setores.features
    .map(({ geometry, properties }) => ({ setor: properties, ponto: pontoDoSetor(geometry) }))
    .sort((a, b) => a.setor.ranking - b.setor.ranking)
    .slice(0, quantidade)
}

// Guloso por semente, como a API: a equipe nasce no setor livre de melhor ranking e recebe os
// vizinhos livres mais próximos; dentro da equipe, os setores saem em ordem de ranking.
function dividirPorProximidade(livres: Candidato[], porEquipe: number): SetorProps[][] {
  const grupos: SetorProps[][] = []
  let restantes = [...livres]
  while (restantes.length > 0) {
    const [semente, ...outros] = restantes
    const vizinhos = outros
      .sort(
        (a, b) => distanciaMetros(semente.ponto, a.ponto) - distanciaMetros(semente.ponto, b.ponto),
      )
      .slice(0, porEquipe - 1)
    const grupo = [semente, ...vizinhos].map(({ setor }) => setor)
    grupos.push(grupo.sort((a, b) => a.ranking - b.ranking))
    restantes = restantes.filter(({ setor }) => !grupo.includes(setor))
  }
  return grupos
}

// Média dos vértices do primeiro anel: aproximação do ST_PointOnSurface, suficiente para o mock.
function pontoDoSetor(geometria: Geometry): Coordenada {
  const anel: Position[] =
    geometria.type === 'MultiPolygon'
      ? geometria.coordinates[0][0]
      : geometria.type === 'Polygon'
        ? geometria.coordinates[0]
        : []
  const soma = anel.reduce(([lon, lat], [x, y]) => [lon + x, lat + y], [0, 0])
  return { lon: soma[0] / (anel.length || 1), lat: soma[1] / (anel.length || 1) }
}

function pesVencidos(
  pontos: PontosEstrategicosCollection,
  codigos: Set<string>,
): PontoVencidoDoPlano[] {
  return (
    pontos.features
      .map(({ properties }) => properties)
      .filter(({ vencido, cd_setor }) => vencido && cd_setor !== null && codigos.has(cd_setor))
      // Mesma ordem da API: nunca vistoriados primeiro, depois os mais atrasados.
      .sort(
        (a, b) =>
          (b.dias_sem_vistoria ?? Infinity) - (a.dias_sem_vistoria ?? Infinity) || a.id - b.id,
      )
      .flatMap(({ id, nome, cd_setor, dias_sem_vistoria }) =>
        cd_setor === null ? [] : [{ id, nome, cd_setor, dias_sem_vistoria }],
      )
  )
}

function paraSetorDoPlano(setor: SetorProps): SetorDoPlano {
  const { cd_setor, rotulo, prioridade, motivos } = setor
  return { cd_setor, rotulo, prioridade, motivos }
}
