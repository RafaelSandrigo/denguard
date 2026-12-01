import { describe, expect, it } from 'vitest'
import { linkDaTela } from './linkDaTela'

describe('linkDaTela', () => {
  it('mantém o ?mock para o plano B da gravação', () => {
    expect(linkDaTela('/agente', '?mock')).toBe('/agente?mock')
    expect(linkDaTela('/denuncia', '?foo=1&mock')).toBe('/denuncia?mock')
  })

  it('não leva outros parâmetros para a tela de campo', () => {
    expect(linkDaTela('/agente', '')).toBe('/agente')
    expect(linkDaTela('/denuncia', '?foo=1')).toBe('/denuncia')
  })
})
