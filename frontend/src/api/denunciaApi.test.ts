import { describe, expect, it } from 'vitest'
import { FakeHttpClient } from '../test/FakeHttpClient'
import { enviarDenuncia } from './denunciaApi'

describe('enviarDenuncia', () => {
  it('envia o formulário para /api/v1/denuncias e devolve o setor calculado', async () => {
    const http = new FakeHttpClient({
      '/api/v1/denuncias': { id: 7, cd_setor: '350650805000001' },
    })
    const form = new FormData()
    form.append('descricao', 'Pneus com água')

    await expect(enviarDenuncia(http, form)).resolves.toEqual({
      id: 7,
      cd_setor: '350650805000001',
    })
    expect(http.requestedPaths).toEqual(['/api/v1/denuncias'])
    expect(http.sentForms[0].get('descricao')).toBe('Pneus com água')
  })
})
