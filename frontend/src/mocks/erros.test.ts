import { describe, expect, it } from 'vitest'
import { erroForaDosSetores } from './erros'

describe('erroForaDosSetores', () => {
  it('repete o 422 da API, com o ponto recebido em lat e lon', () => {
    const erro = erroForaDosSetores('/api/v1/visitas', { lat: -23.55, lon: -46.63 })

    expect(erro.status).toBe(422)
    expect(erro.message).toBe('Dados inválidos: lat, lon.')
    expect(erro.campos.lat).toEqual([
      'fora dos setores carregados: lat -23.55, lon -46.63; esperado ponto dentro de um setor',
    ])
    expect(Object.keys(erro.campos)).toEqual(['lat', 'lon'])
  })
})
