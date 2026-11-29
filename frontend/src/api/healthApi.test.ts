import { describe, expect, it } from 'vitest'
import { fetchHealthStatus, type HealthStatus } from './healthApi'
import { FakeHttpClient } from '../test/FakeHttpClient'

describe('fetchHealthStatus', () => {
  it('lê o estado em /api/v1/health', async () => {
    const expected: HealthStatus = { status: 'ok', database: 'denguard', postgis: '3.5.7' }
    const http = new FakeHttpClient({ '/api/v1/health': expected })

    await expect(fetchHealthStatus(http)).resolves.toEqual(expected)
    expect(http.requestedPaths).toEqual(['/api/v1/health'])
  })

  it('propaga a falha do cliente HTTP', async () => {
    const http = new FakeHttpClient({})

    await expect(fetchHealthStatus(http)).rejects.toThrow('/api/v1/health')
  })
})
