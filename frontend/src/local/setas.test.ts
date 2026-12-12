import { describe, expect, it } from 'vitest'
import { deslocamentoDaSeta } from './setas'

describe('deslocamentoDaSeta', () => {
  it.each([
    ['ArrowUp', [0, -20]],
    ['ArrowDown', [0, 20]],
    ['ArrowLeft', [-20, 0]],
    ['ArrowRight', [20, 0]],
  ])('move o marcador com a tecla %s', (tecla, esperado) => {
    expect(deslocamentoDaSeta(tecla, false)).toEqual(esperado)
  })

  it('triplica o passo com Shift', () => {
    expect(deslocamentoDaSeta('ArrowDown', true)?.[1]).toBe(60)
  })

  it('ignora as outras teclas', () => {
    expect(deslocamentoDaSeta('+', false)).toBeNull()
  })
})
