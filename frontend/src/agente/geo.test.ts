import type { Polygon } from 'geojson'
import { describe, expect, it } from 'vitest'
import type { PontosEstrategicosCollection, SetoresCollection, SetorProps } from '../api/types'
import { distanciaMetros, pontoNaGeometria, pontosProximos, setorDoPonto } from './geo'

const QUADRADO: Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [-50.35, -21.3],
      [-50.33, -21.3],
      [-50.33, -21.28],
      [-50.35, -21.28],
      [-50.35, -21.3],
    ],
    [
      [-50.342, -21.292],
      [-50.338, -21.292],
      [-50.338, -21.288],
      [-50.342, -21.288],
      [-50.342, -21.292],
    ],
  ],
}

describe('distanciaMetros', () => {
  it('mede 0,001 grau de longitude em Birigui como cerca de 104 m', () => {
    const metros = distanciaMetros({ lat: -21.29, lon: -50.34 }, { lat: -21.29, lon: -50.339 })
    expect(Math.round(metros)).toBe(104)
  })
})

describe('pontoNaGeometria', () => {
  it('aceita ponto dentro do anel externo', () => {
    expect(pontoNaGeometria({ lat: -21.295, lon: -50.345 }, QUADRADO)).toBe(true)
  })

  it('recusa ponto dentro do buraco', () => {
    expect(pontoNaGeometria({ lat: -21.29, lon: -50.34 }, QUADRADO)).toBe(false)
  })

  it('recusa ponto fora', () => {
    expect(pontoNaGeometria({ lat: -21.27, lon: -50.34 }, QUADRADO)).toBe(false)
  })

  it('procura em cada polígono de um MultiPolygon', () => {
    const multi = { type: 'MultiPolygon' as const, coordinates: [[QUADRADO.coordinates[0]]] }
    expect(pontoNaGeometria({ lat: -21.29, lon: -50.34 }, multi)).toBe(true)
  })
})

describe('setorDoPonto', () => {
  const setores = {
    type: 'FeatureCollection',
    data_referencia: '2026-11-29T18:00:00Z',
    features: [
      { type: 'Feature', geometry: QUADRADO, properties: { rotulo: 'Centro' } as SetorProps },
    ],
  } as SetoresCollection

  it('devolve o setor que contém o ponto', () => {
    expect(setorDoPonto(setores, { lat: -21.295, lon: -50.345 })?.rotulo).toBe('Centro')
  })

  it('devolve null fora dos setores', () => {
    expect(setorDoPonto(setores, { lat: -21.1, lon: -50.1 })).toBeNull()
  })
})

describe('pontosProximos', () => {
  const ponto = (id: number, lon: number) => ({
    type: 'Feature' as const,
    geometry: { type: 'Point' as const, coordinates: [lon, -21.29] },
    properties: {
      id,
      nome: `exemplo ${id}`,
    } as PontosEstrategicosCollection['features'][number]['properties'],
  })
  const pontos: PontosEstrategicosCollection = {
    type: 'FeatureCollection',
    features: [ponto(1, -50.3385), ponto(2, -50.3395), ponto(3, -50.33)],
  }

  it('filtra pelo raio e ordena do mais perto para o mais longe', () => {
    const proximos = pontosProximos(pontos, { lat: -21.29, lon: -50.34 }, 200)
    expect(proximos.map(({ id, distancia_m }) => [id, distancia_m])).toEqual([
      [2, 52],
      [1, 155],
    ])
  })
})
