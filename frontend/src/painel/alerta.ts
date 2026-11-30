import type { DiaPrevisao, NivelAlerta, Tendencia } from '../api/types'

export type InfoNivel = { cor: string; texto: string; nome: string; descricao: string }

// Cores e significados do InfoDengue: o painel fala a mesma língua da vigilância epidemiológica.
const NIVEIS: Record<NivelAlerta, InfoNivel> = {
  1: { cor: '#2e9d4f', texto: '#fff', nome: 'Verde', descricao: 'Baixa transmissão' },
  2: {
    cor: '#f2c40f',
    texto: '#1f2328',
    nome: 'Amarelo',
    descricao: 'Atenção: clima favorável ao mosquito',
  },
  3: { cor: '#f07b16', texto: '#fff', nome: 'Laranja', descricao: 'Transmissão sustentada' },
  4: { cor: '#d62828', texto: '#fff', nome: 'Vermelho', descricao: 'Epidemia' },
}

/**
 * Cor e texto do nível de alerta do InfoDengue (1 a 4).
 *
 * Exemplo: `infoNivel(3).nome` devolve `'Laranja'`
 */
export function infoNivel(nivel: number): InfoNivel {
  if (!(nivel in NIVEIS)) throw new RangeError(`nível ${nivel} fora do esperado (1, 2, 3 ou 4)`)
  return NIVEIS[nivel as NivelAlerta]
}

const TENDENCIAS: Record<Tendencia, { seta: string; texto: string }> = {
  subindo: { seta: '↑', texto: 'Subindo' },
  caindo: { seta: '↓', texto: 'Caindo' },
  estavel: { seta: '→', texto: 'Estável' },
}

/**
 * Seta e texto da tendência que vem da view alerta_atual.
 *
 * Exemplo: `infoTendencia('subindo').seta` devolve `'↑'`
 */
export function infoTendencia(tendencia: Tendencia): { seta: string; texto: string } {
  return TENDENCIAS[tendencia]
}

/**
 * Semana epidemiológica no formato que a vigilância usa.
 *
 * Exemplo: `formatarSemana(202646)` devolve `'SE 46/2026'`
 */
export function formatarSemana(se: number): string {
  if (!Number.isInteger(se) || se < 100000) {
    throw new RangeError(`semana ${se} fora do esperado (AAAASS, ex.: 202646)`)
  }
  return `SE ${String(se % 100).padStart(2, '0')}/${Math.floor(se / 100)}`
}

/**
 * Chuva somada nos primeiros dias da previsão, em mm.
 *
 * Exemplo: `somarChuva(previsao, 7)` devolve o total da próxima semana
 */
export function somarChuva(previsao: DiaPrevisao[], dias: number): number {
  const total = previsao.slice(0, dias).reduce((soma, { precip_mm }) => soma + precip_mm, 0)
  return Math.round(total * 10) / 10
}

/**
 * Altura de cada barra de um minigráfico, proporcional ao maior valor.
 *
 * Exemplo: `alturasBarras([10, 20], 40)` devolve `[20, 40]`
 */
export function alturasBarras(valores: number[], alturaMaxima: number): number[] {
  const maior = Math.max(...valores, 0)
  if (maior === 0) return valores.map(() => 0)
  return valores.map((valor) => (valor / maior) * alturaMaxima)
}

/**
 * Data ISO (AAAA-MM-DD) como dia/mês, sem passar por fuso horário.
 *
 * Exemplo: `formatarDiaMes('2026-12-06')` devolve `'06/12'`
 */
export function formatarDiaMes(data: string): string {
  const [, mes, dia] = data.split('-')
  if (!mes || !dia) throw new RangeError(`data "${data}" fora do esperado (AAAA-MM-DD)`)
  return `${dia}/${mes}`
}
