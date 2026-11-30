import { describe, expect, it } from 'vitest'
import type { DiaPrevisao } from '../api/types'
import {
  alturasBarras,
  formatarDiaMes,
  formatarSemana,
  infoNivel,
  infoTendencia,
  somarChuva,
} from './alerta'

describe('infoNivel', () => {
  it.each([
    [1, 'Verde'],
    [2, 'Amarelo'],
    [3, 'Laranja'],
    [4, 'Vermelho'],
  ])('nível %s é %s', (nivel, nome) => {
    expect(infoNivel(nivel).nome).toBe(nome)
  })

  it('recusa nível fora de 1 a 4', () => {
    expect(() => infoNivel(5)).toThrow('nível 5 fora do esperado (1, 2, 3 ou 4)')
  })
})

describe('infoTendencia', () => {
  it('traduz a tendência em seta', () => {
    expect(infoTendencia('subindo')).toEqual({ seta: '↑', texto: 'Subindo' })
    expect(infoTendencia('estavel')).toEqual({ seta: '→', texto: 'Estável' })
  })
})

describe('formatarSemana', () => {
  it('escreve a semana epidemiológica com dois dígitos', () => {
    expect(formatarSemana(202646)).toBe('SE 46/2026')
    expect(formatarSemana(202601)).toBe('SE 01/2026')
  })

  it('recusa valor que não é AAAASS', () => {
    expect(() => formatarSemana(46)).toThrow('semana 46 fora do esperado (AAAASS, ex.: 202646)')
  })
})

describe('somarChuva', () => {
  const dia = (precip_mm: number): DiaPrevisao => ({
    data: '2026-11-29',
    temp_min: 20,
    temp_max: 30,
    precip_mm,
  })

  it('soma só os primeiros dias pedidos', () => {
    expect(somarChuva([dia(4.1), dia(10.5), dia(100)], 2)).toBe(14.6)
  })

  it('devolve zero sem previsão', () => {
    expect(somarChuva([], 7)).toBe(0)
  })
})

describe('alturasBarras', () => {
  it('é proporcional ao maior valor', () => {
    expect(alturasBarras([10, 20, 40], 40)).toEqual([10, 20, 40])
  })

  it('não divide por zero quando tudo é zero', () => {
    expect(alturasBarras([0, 0], 40)).toEqual([0, 0])
  })
})

describe('formatarDiaMes', () => {
  it('escreve dia/mês', () => {
    expect(formatarDiaMes('2026-12-06')).toBe('06/12')
  })

  it('recusa data fora do formato', () => {
    expect(() => formatarDiaMes('06/12')).toThrow('data "06/12" fora do esperado (AAAA-MM-DD)')
  })
})
