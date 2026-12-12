import { describe, expect, it } from 'vitest'
import { escolherTema } from './tema'

describe('escolherTema', () => {
  it('segue o sistema na primeira visita', () => {
    expect(escolherTema(null, true)).toBe('escuro')
    expect(escolherTema(null, false)).toBe('claro')
  })

  it('respeita a escolha salva acima do sistema', () => {
    expect(escolherTema('claro', true)).toBe('claro')
    expect(escolherTema('escuro', false)).toBe('escuro')
  })

  it('ignora valor salvo desconhecido', () => {
    expect(escolherTema('roxo', false)).toBe('claro')
  })
})
