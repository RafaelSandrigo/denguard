import { describe, expect, it } from 'vitest'
import { dimensoesReduzidas } from './foto'

describe('dimensoesReduzidas', () => {
  it('reduz pelo maior lado mantendo a proporção', () => {
    expect(dimensoesReduzidas(4000, 3000)).toEqual({ largura: 1280, altura: 960 })
    expect(dimensoesReduzidas(3000, 4000)).toEqual({ largura: 960, altura: 1280 })
  })

  it('não amplia foto pequena', () => {
    expect(dimensoesReduzidas(800, 600)).toEqual({ largura: 800, altura: 600 })
  })
})
