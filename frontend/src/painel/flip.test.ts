import { describe, expect, it } from 'vitest'
import { calcularFlip, retanguloCentral } from './flip'

describe('calcularFlip', () => {
  it('leva o centro do popup ao centro do card, na escala dele', () => {
    const card = { left: 100, top: 50, width: 200, height: 100 }
    const popup = { left: 300, top: 200, width: 800, height: 400 }
    expect(calcularFlip(card, popup)).toEqual({ dx: -500, dy: -300, sx: 0.25, sy: 0.25 })
  })

  it('é neutro quando origem e alvo coincidem', () => {
    const mesmo = { left: 10, top: 10, width: 50, height: 50 }
    expect(calcularFlip(mesmo, mesmo)).toEqual({ dx: 0, dy: 0, sx: 1, sy: 1 })
  })

  it('recusa alvo sem tamanho', () => {
    const card = { left: 0, top: 0, width: 10, height: 10 }
    expect(() => calcularFlip(card, { ...card, width: 0 })).toThrow('alvo 0×10')
  })
})

describe('retanguloCentral', () => {
  it('centraliza no container', () => {
    const mapa = { left: 100, top: 200, width: 1000, height: 600 }
    expect(retanguloCentral(mapa, 800, 400)).toEqual({
      left: 200,
      top: 300,
      width: 800,
      height: 400,
    })
  })
})
