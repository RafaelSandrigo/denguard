import { describe, expect, it } from 'vitest'
import { telaDoCaminho } from './rotas'

describe('telaDoCaminho', () => {
  it.each([
    ['/', 'painel'],
    ['/agente', 'agente'],
    ['/denuncia', 'denuncia'],
    ['/sobre', 'sobre'],
    ['/sobre/', 'sobre'],
    ['/plano/imprimir', 'plano-imprimir'],
    ['/plano', 'painel'],
    ['/qualquer-outra', 'painel'],
  ])('abre %s na tela %s', (caminho, tela) => {
    expect(telaDoCaminho(caminho)).toBe(tela)
  })
})
