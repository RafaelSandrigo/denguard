import { describe, expect, it } from 'vitest'
import { FakeHttpClient } from '../test/FakeHttpClient'
import { ClienteHibrido } from './ClienteHibrido'

describe('ClienteHibrido', () => {
  const real = new FakeHttpClient({ '/api/v1/ranking?limite=10': 'real' })
  const mock = new FakeHttpClient({
    '/api/v1/plano-semana?equipes=4': 'mock',
    '/api/v1/visitas': 'mock',
  })
  const cliente = new ClienteHibrido(real, mock, ['/api/v1/ranking'])

  it('manda para a API real o caminho já implementado, mesmo com query', async () => {
    await expect(cliente.getJson('/api/v1/ranking?limite=10')).resolves.toBe('real')
  })

  it('responde com o mock o que o backend ainda não tem', async () => {
    await expect(cliente.getJson('/api/v1/plano-semana?equipes=4')).resolves.toBe('mock')
    await expect(cliente.postForm('/api/v1/visitas', new FormData())).resolves.toBe('mock')
  })
})
