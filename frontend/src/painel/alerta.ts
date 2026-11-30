import type { Alerta, DiaPrevisao, NivelAlerta, SemanaHistorico, Tendencia } from '../api/types'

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
  const total = previsao.slice(0, dias).reduce((soma, { precip_mm }) => soma + (precip_mm ?? 0), 0)
  return Math.round(total * 10) / 10
}

/**
 * Altura de cada barra de um minigráfico, proporcional ao maior valor. Sem dado (null) vira 0.
 *
 * Exemplo: `alturasBarras([10, 20, null], 40)` devolve `[20, 40, 0]`
 */
export function alturasBarras(valores: (number | null)[], alturaMaxima: number): number[] {
  const numeros = valores.map((valor) => valor ?? 0)
  const maior = Math.max(...numeros, 0)
  if (maior === 0) return numeros.map(() => 0)
  return numeros.map((valor) => (valor / maior) * alturaMaxima)
}

/**
 * Semanas do gráfico em ordem cronológica, terminando na semana atual. A API manda o histórico
 * sem a semana atual e da mais recente para a mais antiga (CONTRATO_API.md, GET /alerta).
 *
 * Exemplo: `serieSemanas(alerta).at(-1).se === alerta.se`
 */
export function serieSemanas(alerta: Alerta): SemanaHistorico[] {
  const anteriores = alerta.historico.filter(({ se }) => se < alerta.se).sort((a, b) => a.se - b.se)
  return [...anteriores, { se: alerta.se, casos_est: alerta.casos_est, nivel: alerta.nivel }]
}

/**
 * Dia com mais chuva prevista, ignorando dias sem dado; null se nenhum dia tiver chuva informada.
 *
 * Exemplo: `diaMaisChuvoso(previsao)?.data` devolve `'2026-12-06'`
 */
export function diaMaisChuvoso(previsao: DiaPrevisao[]): DiaPrevisao | null {
  return previsao.reduce<DiaPrevisao | null>((maior, dia) => {
    if (dia.precip_mm === null) return maior
    return !maior || dia.precip_mm > (maior.precip_mm ?? 0) ? dia : maior
  }, null)
}

/**
 * Número no formato brasileiro, ou "sem dado" quando a API manda null.
 *
 * Exemplo: `formatarNumero(1.3872, 2)` devolve `'1,39'`
 */
export function formatarNumero(valor: number | null, casas = 0): string {
  if (valor === null) return 'sem dado'
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })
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
