import { describe, expect, it } from 'vitest'
import type { Alerta, DiaPrevisao } from '../api/types'
import { serieSemanas } from './alerta'
import {
  barrasDeCasos,
  barrasDeChuva,
  fatosDeCasos,
  fatosDeChuva,
  mediaDoGrafico,
  miniBarrasDeChuva,
} from './graficos'

const ALERTA: Alerta = {
  geocode: '3506508',
  municipio: 'Birigui',
  se: 202646,
  data_ini_se: '2026-11-15',
  nivel: 1,
  casos_est: 50,
  rt: 1.3872,
  tendencia: 'subindo',
  historico: [
    { se: 202645, casos_est: 60, nivel: 2 },
    { se: 202644, casos_est: null, nivel: 1 },
  ],
  previsao: [],
}
const dia = (data: string, precip_mm: number | null): DiaPrevisao => ({
  data,
  temp_min: 21.1,
  temp_max: 29.6,
  precip_mm,
})
const DIAS = [dia('2026-12-05', 16.8), dia('2026-12-06', 111.6), dia('2026-12-07', null)]

describe('barrasDeCasos', () => {
  it('marca a semana atual e o pico, e mostra semana sem dado', () => {
    const barras = barrasDeCasos(serieSemanas(ALERTA))
    expect(barras.map(({ texto, etiqueta }) => [texto, etiqueta])).toEqual([
      ['–', undefined],
      ['60', 'pico'],
      ['50', 'agora'],
    ])
    expect(barras[1].dica).toEqual(['SE 45/2026', '60 casos', 'nível 2 · Amarelo'])
  })
})

describe('barrasDeChuva', () => {
  it('destaca só o dia mais chuvoso', () => {
    const barras = barrasDeChuva(DIAS)
    expect(barras.map(({ tom }) => tom)).toEqual(['chuva', 'chuva-pico', 'chuva'])
    expect(barras[1].dica).toEqual(['dom 06/12', '111,6 mm', '21° a 30°'])
  })
})

describe('miniBarrasDeChuva', () => {
  it('leva o mm de cada dia para a barra e para a dica, no mesmo formato do popup', () => {
    const barras = miniBarrasDeChuva(DIAS)

    expect(barras.map(({ valor }) => valor)).toEqual([16.8, 111.6, null])
    expect(barras.map(({ dica }) => dica)).toEqual([
      '05/12 · 16,8 mm',
      '06/12 · 111,6 mm',
      '07/12 · sem dado',
    ])
    expect(barras.map(({ apagada }) => apagada)).toEqual([true, false, true])
  })
})

describe('fatosDeCasos', () => {
  it('mostra o pico quando a semana atual não é o recorde', () => {
    expect(fatosDeCasos(ALERTA).map(({ valor }) => valor)).toEqual(['50', '60', '1,39'])
  })

  it('diz "recorde" em vez de repetir o número da semana atual', () => {
    expect(fatosDeCasos({ ...ALERTA, casos_est: 76 })[1]).toEqual({
      valor: 'recorde',
      rotulo: 'maior número das 3 semanas',
    })
  })
})

describe('fatosDeChuva', () => {
  it('soma, acha o pico e a máxima', () => {
    expect(fatosDeChuva(DIAS).map(({ valor }) => valor)).toEqual(['128,4 mm', '111,6 mm', '30 °C'])
  })

  it('não inventa número sem previsão', () => {
    expect(fatosDeChuva([]).map(({ valor }) => valor)).toEqual(['sem dado', 'sem dado', '–'])
  })
})

describe('mediaDoGrafico', () => {
  it('escreve a média com a unidade', () => {
    expect(mediaDoGrafico([10, 14.4], 1, 'mm/dia')).toEqual({
      valor: 12.2,
      texto: 'média 12,2 mm/dia',
    })
  })

  it('some sem valores ou só com zeros', () => {
    expect(mediaDoGrafico([null], 0, 'casos')).toBeNull()
    expect(mediaDoGrafico([0, 0], 0, 'casos')).toBeNull()
  })
})
