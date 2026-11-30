import type { Geometry, Position } from 'geojson'
import type {
  PontoEstrategicoProps,
  PontosEstrategicosCollection,
  SetoresCollection,
  SetorProps,
} from '../api/types'

export type Coordenada = { lat: number; lon: number }
export type PontoProximo = PontoEstrategicoProps & { distancia_m: number }

const RAIO_TERRA_M = 6_371_000
const radianos = (graus: number) => (graus * Math.PI) / 180

/**
 * Distância em metros entre duas coordenadas (haversine). Suficiente para raios de centenas de metros.
 *
 * Exemplo: `distanciaMetros({ lat: -21.29, lon: -50.34 }, { lat: -21.29, lon: -50.339 })` ≈ 104
 */
export function distanciaMetros(a: Coordenada, b: Coordenada): number {
  const dLat = radianos(b.lat - a.lat)
  const dLon = radianos(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radianos(a.lat)) * Math.cos(radianos(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * RAIO_TERRA_M * Math.asin(Math.sqrt(h))
}

// Ray casting: conta quantas arestas do anel um raio horizontal a partir do ponto cruza.
function dentroDoAnel({ lat, lon }: Coordenada, anel: Position[]): boolean {
  let dentro = false
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i]
    const [xj, yj] = anel[j]
    const cruza = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    if (cruza) dentro = !dentro
  }
  return dentro
}

function dentroDoPoligono(ponto: Coordenada, aneis: Position[][]): boolean {
  const [externo, ...buracos] = aneis
  return dentroDoAnel(ponto, externo) && !buracos.some((buraco) => dentroDoAnel(ponto, buraco))
}

/**
 * Diz se a coordenada cai dentro de um Polygon ou MultiPolygon do GeoJSON (buracos excluídos).
 *
 * Exemplo: `pontoNaGeometria({ lat: -21.29, lon: -50.34 }, setor.geometry)`
 */
export function pontoNaGeometria(ponto: Coordenada, geometria: Geometry): boolean {
  if (geometria.type === 'Polygon') return dentroDoPoligono(ponto, geometria.coordinates)
  if (geometria.type === 'MultiPolygon') {
    return geometria.coordinates.some((poligono) => dentroDoPoligono(ponto, poligono))
  }
  return false
}

/**
 * Setor censitário onde o agente está, ou null se estiver fora dos setores carregados.
 *
 * Exemplo: `setorDoPonto(setores, { lat: -21.29, lon: -50.34 })?.rotulo`
 */
export function setorDoPonto(setores: SetoresCollection, ponto: Coordenada): SetorProps | null {
  const feature = setores.features.find(({ geometry }) => pontoNaGeometria(ponto, geometry))
  return feature?.properties ?? null
}

/**
 * Pontos estratégicos a até `raio` metros, do mais perto para o mais longe.
 *
 * Exemplo: `pontosProximos(pontos, posicao, 200)[0].distancia_m`
 */
export function pontosProximos(
  pontos: PontosEstrategicosCollection,
  ponto: Coordenada,
  raio = 200,
): PontoProximo[] {
  return pontos.features
    .map(({ geometry, properties }) => {
      const [lon, lat] = geometry.coordinates
      return { ...properties, distancia_m: Math.round(distanciaMetros(ponto, { lat, lon })) }
    })
    .filter(({ distancia_m }) => distancia_m <= raio)
    .sort((a, b) => a.distancia_m - b.distancia_m)
}
