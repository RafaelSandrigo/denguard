import { describe, expect, it } from 'vitest'
import { FakeHttpClient } from '../test/FakeHttpClient'
import { enviarVisita, type RespostaVisita } from './agenteApi'

describe('enviarVisita', () => {
  it('envia o formulário para /api/v1/visitas e devolve o novo ranking', async () => {
    const resposta: RespostaVisita = {
      id: 42,
      cd_setor: '350650805000001',
      setor: { ranking: 2, prioridade: 0.61 },
    }
    const http = new FakeHttpClient({ '/api/v1/visitas': resposta })
    const form = new FormData()
    form.append('lat', '-21.29')

    await expect(enviarVisita(http, form)).resolves.toEqual(resposta)
    expect(http.requestedPaths).toEqual(['/api/v1/visitas'])
    expect(http.sentForms[0].get('lat')).toBe('-21.29')
  })
})
