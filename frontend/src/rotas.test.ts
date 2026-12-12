import { describe, expect, it } from 'vitest'
import { telaDoCaminho } from './rotas'

describe('telaDoCaminho', () => {
  it.each([
    ['/', 'sobre'],
    ['/painel', 'painel'],
    ['/painel/', 'painel'],
    ['/agente', 'agente'],
    ['/denuncia', 'denuncia'],
    ['/sobre', 'sobre'],
    ['/sobre/', 'sobre'],
    ['/plano/imprimir', 'plano-imprimir'],
    ['/plano', 'sobre'],
    ['/qualquer-outra', 'sobre'],
  ])('abre %s na tela %s', (caminho, tela) => {
    expect(telaDoCaminho(caminho)).toBe(tela)
  })
})
