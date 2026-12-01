import { describe, expect, it } from 'vitest'
import { calcularFaixas, corPrioridade, faixaPrioridade } from './cores'

const PRIORIDADES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]

describe('calcularFaixas', () => {
  it('corta nos quintis da distribuição', () => {
    expect(calcularFaixas(PRIORIDADES).map(({ ate }) => ate)).toEqual([
      0.3,
      0.5,
      0.7,
      0.9,
      Infinity,
    ])
  })

  it('escreve os rótulos com vírgula decimal', () => {
    expect(calcularFaixas(PRIORIDADES).map(({ rotulo }) => rotulo)).toEqual([
      'até 0,30',
      'até 0,50',
      'até 0,70',
      'até 0,90',
      '0,90 ou mais',
    ])
  })

  it('usa texto escuro nas quatro primeiras cores e claro na última', () => {
    expect(calcularFaixas(PRIORIDADES).map(({ texto }) => texto)).toEqual([
      '#1B1A12',
      '#1B1A12',
      '#1B1A12',
      '#1B1A12',
      '#FFFFFF',
    ])
  })

  it('recusa lista vazia', () => {
    expect(() => calcularFaixas([])).toThrow('esperado ao menos uma prioridade; veio lista vazia')
  })
})

describe('faixaPrioridade', () => {
  const faixas = calcularFaixas(PRIORIDADES)

  it('devolve a primeira faixa cujo limite supera a prioridade', () => {
    expect(faixaPrioridade(0.5, faixas).rotulo).toBe('até 0,70')
  })

  it('recusa valor fora de 0 a 1', () => {
    expect(() => faixaPrioridade(-0.1, faixas)).toThrow('prioridade -0.1 fora do esperado (0 a 1)')
  })
})

describe('corPrioridade', () => {
  const faixas = calcularFaixas(PRIORIDADES)

  it.each([
    [0.1, '#EFE2B8'],
    [0.3, '#F2C36B'],
    [0.69, '#EE9A4D'],
    [0.9, '#B5243A'],
    [1, '#B5243A'],
  ])('prioridade %s vira %s', (prioridade, cor) => {
    expect(corPrioridade(prioridade, faixas)).toBe(cor)
  })

  it('recusa valor fora de 0 a 1', () => {
    expect(() => corPrioridade(1.2, faixas)).toThrow('prioridade 1.2 fora do esperado (0 a 1)')
  })
})
