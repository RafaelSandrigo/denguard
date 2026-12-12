import { describe, expect, it } from 'vitest'
import type { SetoresCollection, SetorProps } from '../api/types'
import { registrarDenunciaMock } from './denunciaMock'

const SETORES = {
  type: 'FeatureCollection',
  data_referencia: '2026-11-29T18:00:00Z',
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-50.35, -21.3],
            [-50.34, -21.3],
            [-50.34, -21.29],
            [-50.35, -21.29],
            [-50.35, -21.3],
          ],
        ],
      },
      properties: { cd_setor: 'A' } as SetorProps,
    },
  ],
} as SetoresCollection

const formEm = (lon: number) => {
  const form = new FormData()
  form.append('lat', '-21.295')
  form.append('lon', String(lon))
  form.append('descricao', 'Pneus com água')
  return form
}

describe('registrarDenunciaMock', () => {
  it('devolve o setor onde a denúncia caiu', () => {
    expect(registrarDenunciaMock(SETORES, formEm(-50.345), 3)).toEqual({
      id: 3,
      cd_setor: 'A',
      duplicada: false,
    })
  })

  it('responde o mesmo 422 da API fora dos setores', () => {
    expect(() => registrarDenunciaMock(SETORES, formEm(-50.1), 1)).toThrow(
      'Dados inválidos: lat, lon.',
    )
  })
})
