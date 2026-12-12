import { describe, expect, it } from 'vitest'
import { itensVisiveis, quantosCabem } from './lista'

describe('quantosCabem', () => {
  it('sobra pequena só estica os itens', () => {
    expect(quantosCabem(370, 50, 3)).toBe(7)
  })

  it('sobra acima de 25% por item ganha mais um', () => {
    expect(quantosCabem(149, 50, 2)).toBe(3)
    expect(quantosCabem(120, 50, 2)).toBe(2)
  })

  it('nunca mostra menos que o mínimo', () => {
    expect(quantosCabem(40, 50, 3)).toBe(3)
    expect(quantosCabem(0, 50, 3)).toBe(3)
  })

  it('recusa altura de item inválida', () => {
    expect(() => quantosCabem(300, 0, 3)).toThrow('alturaItem 0')
  })
})

describe('itensVisiveis', () => {
  it('reserva o lugar do botão quando há itens escondidos', () => {
    expect(itensVisiveis(400, 269)).toBe(7)
  })

  it('mostra todos, sem botão, quando cabem', () => {
    expect(itensVisiveis(400, 8)).toBe(8)
    expect(itensVisiveis(400, 0)).toBe(0)
  })
})
