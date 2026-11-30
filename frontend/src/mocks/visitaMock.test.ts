import { describe, expect, it } from 'vitest'
import type { SetoresCollection, SetorProps } from '../api/types'
import { registrarVisitaMock } from './visitaMock'

const quadrado = (lon: number) => ({
  type: 'Polygon' as const,
  coordinates: [
    [
      [lon, -21.3],
      [lon + 0.01, -21.3],
      [lon + 0.01, -21.29],
      [lon, -21.29],
      [lon, -21.3],
    ],
  ],
})

const setor = (cd_setor: string, prioridade: number): SetorProps =>
  ({
    cd_setor,
    domicilios: 2,
    imoveis_trabalhados_30d: 0,
    risco_estrutural: 0.5,
    c_foco: 0.5,
    c_pe: 0,
    prioridade,
  }) as SetorProps

const SETORES = {
  type: 'FeatureCollection',
  data_referencia: '2026-11-29T18:00:00Z',
  features: [
    { type: 'Feature', geometry: quadrado(-50.35), properties: setor('A', 0.6) },
    { type: 'Feature', geometry: quadrado(-50.33), properties: setor('B', 0.4) },
  ],
} as SetoresCollection

const formEm = (lon: number) => {
  const form = new FormData()
  form.append('lat', '-21.295')
  form.append('lon', String(lon))
  form.append('situacao', 'trabalhado')
  return form
}

describe('registrarVisitaMock', () => {
  it('recalcula a prioridade e o ranking do setor visitado', () => {
    expect(registrarVisitaMock(SETORES, formEm(-50.345), 7)).toEqual({
      id: 7,
      cd_setor: 'A',
      setor: { ranking: 2, prioridade: 0.3 },
    })
  })

  it('responde 422 fora dos setores', () => {
    expect(() => registrarVisitaMock(SETORES, formEm(-50.1), 1)).toThrow(
      'A localização está fora dos setores de Birigui.',
    )
  })
})
