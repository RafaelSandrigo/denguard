import { describe, expect, it } from 'vitest'
import { calcularFaixas, corEquipe, corPrioridade, indiceFaixa, textoSobreFaixa } from './cores'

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

  it('recusa lista vazia', () => {
    expect(() => calcularFaixas([])).toThrow('esperado ao menos uma prioridade; veio lista vazia')
  })
})

describe('corPrioridade', () => {
  const faixas = calcularFaixas(PRIORIDADES)

  it.each([
    [0.1, '#ffffb2'],
    [0.3, '#fecc5c'],
    [0.69, '#fd8d3c'],
    [0.9, '#bd0026'],
    [1, '#bd0026'],
  ])('prioridade %s vira %s', (prioridade, cor) => {
    expect(corPrioridade(prioridade, faixas)).toBe(cor)
  })

  it('recusa valor fora de 0 a 1', () => {
    expect(() => corPrioridade(1.2, faixas)).toThrow('prioridade 1.2 fora do esperado (0 a 1)')
  })
})

describe('indiceFaixa', () => {
  it('vai de 0 a 4 e inclui o maior valor na última faixa', () => {
    const faixas = calcularFaixas(PRIORIDADES)
    expect([0.1, 0.5, 1].map((prioridade) => indiceFaixa(prioridade, faixas))).toEqual([0, 2, 4])
  })
})

describe('textoSobreFaixa', () => {
  it('escurece nos amarelos e clareia nos vermelhos', () => {
    expect(textoSobreFaixa(0)).toBe('#3b2a06')
    expect(textoSobreFaixa(4)).toBe('#ffffff')
  })
})

describe('corEquipe', () => {
  it('dá uma cor diferente a cada uma das 6 equipes', () => {
    expect(new Set([1, 2, 3, 4, 5, 6].map(corEquipe)).size).toBe(6)
  })

  it('recusa equipe zero', () => {
    expect(() => corEquipe(0)).toThrow('equipe 0; esperado 1 ou mais')
  })
})
