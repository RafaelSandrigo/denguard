import { describe, expect, it } from 'vitest'
import type { Alerta, DiaPrevisao } from '../api/types'
import {
  alturasBarras,
  calcularMedia,
  diaDaSemana,
  diaMaisChuvoso,
  formatarDataHora,
  formatarDiaMes,
  formatarNumero,
  formatarSemana,
  infoNivel,
  infoTendencia,
  maiorValor,
  serieSemanas,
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

  it('respeita a ordem e a proporção: maior em 100%, zero sem altura', () => {
    const mm = [4.1, 111.6, 0, 2.4, 27.6]
    const alturas = alturasBarras(mm, 100)

    expect(alturas[1]).toBe(100)
    expect(alturas[2]).toBe(0)
    alturas.forEach((altura, indice) => expect(altura).toBeCloseTo((mm[indice] / 111.6) * 100))
    expect([...alturas].sort((a, b) => a - b)).toEqual(
      [...mm].sort((a, b) => a - b).map((valor) => (valor / 111.6) * 100),
    )
  })

  it('trata sem dado como zero', () => {
    expect(alturasBarras([10, null, 20], 40)).toEqual([20, 0, 40])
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

describe('serieSemanas', () => {
  it('põe o histórico da API em ordem cronológica e termina na semana atual', () => {
    const alerta = {
      se: 202646,
      casos_est: 76,
      nivel: 1,
      historico: [
        { se: 202645, casos_est: 60, nivel: 1 },
        { se: 202644, casos_est: 48, nivel: 1 },
      ],
    } as Alerta
    expect(serieSemanas(alerta).map(({ se }) => se)).toEqual([202644, 202645, 202646])
  })

  it('não repete a semana atual se ela vier no histórico', () => {
    const alerta = {
      se: 202646,
      casos_est: 76,
      nivel: 1,
      historico: [{ se: 202646, casos_est: 76, nivel: 1 }],
    } as Alerta
    expect(serieSemanas(alerta)).toHaveLength(1)
  })
})

describe('diaMaisChuvoso', () => {
  const dia = (data: string, precip_mm: number | null): DiaPrevisao => ({
    data,
    temp_min: null,
    temp_max: null,
    precip_mm,
  })

  it('ignora dias sem dado', () => {
    expect(diaMaisChuvoso([dia('2026-12-01', null), dia('2026-12-02', 3)])?.data).toBe('2026-12-02')
  })

  it('devolve null quando nenhum dia tem chuva informada', () => {
    expect(diaMaisChuvoso([dia('2026-12-01', null)])).toBeNull()
  })
})

describe('formatarNumero', () => {
  it('usa vírgula e escreve sem dado para null', () => {
    expect(formatarNumero(1.3872, 2)).toBe('1,39')
    expect(formatarNumero(null)).toBe('sem dado')
  })
})

describe('calcularMedia', () => {
  it('ignora semanas sem dado', () => {
    expect(calcularMedia([10, null, 20])).toBe(15)
  })

  it('é null sem nenhum dado', () => {
    expect(calcularMedia([null])).toBeNull()
  })
})

describe('maiorValor', () => {
  it('ignora os sem dado', () => {
    expect(maiorValor([10, null, 20])).toBe(20)
    expect(maiorValor([])).toBeNull()
  })
})

describe('diaDaSemana', () => {
  it('não muda de dia pelo fuso', () => {
    expect(diaDaSemana('2026-12-06')).toBe('dom')
  })
})

describe('formatarDataHora', () => {
  it('usa o horário de Birigui', () => {
    expect(formatarDataHora('2026-11-29T18:00:00Z')).toMatch(/^29\/11\/(20)?26, 15:00$/)
  })
})
