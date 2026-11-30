import { describe, expect, it } from 'vitest'
import { fetchAlerta, fetchSetores } from './painelApi'
import type { Alerta, SetoresCollection } from './types'
import { FakeHttpClient } from '../test/FakeHttpClient'

describe('fetchSetores', () => {
  it('lê os setores em /api/v1/setores', async () => {
    const expected: SetoresCollection = {
      type: 'FeatureCollection',
      data_referencia: '2026-11-29T18:00:00Z',
      features: [],
    }
    const http = new FakeHttpClient({ '/api/v1/setores': expected })

    await expect(fetchSetores(http)).resolves.toEqual(expected)
    expect(http.requestedPaths).toEqual(['/api/v1/setores'])
  })
})

describe('fetchAlerta', () => {
  it('lê o alerta em /api/v1/alerta', async () => {
    const expected: Alerta = {
      geocode: '3506508',
      municipio: 'Birigui',
      se: 202646,
      data_ini_se: '2026-11-15',
      nivel: 1,
      casos_est: 76,
      rt: 1.3872,
      tendencia: 'subindo',
      historico: [{ se: 202646, casos_est: 76, nivel: 1 }],
      previsao: [{ data: '2026-11-29', temp_min: 22.1, temp_max: 30.5, precip_mm: 4.1 }],
    }
    const http = new FakeHttpClient({ '/api/v1/alerta': expected })

    await expect(fetchAlerta(http)).resolves.toEqual(expected)
    expect(http.requestedPaths).toEqual(['/api/v1/alerta'])
  })
})
