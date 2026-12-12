import type { Alerta, DiaPrevisao, SemanaHistorico } from '../api/types'
import {
  calcularMedia,
  diaDaSemana,
  diaMaisChuvoso,
  formatarDiaMes,
  formatarNumero,
  formatarSemana,
  infoNivel,
  maiorValor,
  serieSemanas,
} from './alerta'
import type { BarraGrafico } from './GraficoBarras'
import type { MiniBarra } from './MiniBarras'
import type { Fato } from './resumo'
import { pluralizar } from './setor'

/**
 * Barras do popup de casos: uma por semana, com a atual em destaque e o pico marcado.
 *
 * Exemplo: `barrasDeCasos(serieSemanas(alerta)).at(-1).etiqueta` devolve `'agora'`
 */
export function barrasDeCasos(semanas: SemanaHistorico[]): BarraGrafico[] {
  const pico = maiorValor(semanas.map(({ casos_est }) => casos_est))
  return semanas.map(({ se, casos_est, nivel }, indice) => {
    const atual = indice === semanas.length - 1
    return {
      chave: se,
      valor: casos_est,
      texto: casos_est === null ? '–' : formatarNumero(casos_est),
      eixo: ['SE', String(se % 100).padStart(2, '0')],
      dica: [
        formatarSemana(se),
        casos_est === null ? 'sem dado' : pluralizar(Math.round(casos_est), 'caso', 'casos'),
        `nível ${nivel} · ${infoNivel(nivel).nome}`,
      ],
      tom: atual ? 'atual' : 'neutro',
      etiqueta: atual ? 'agora' : casos_est !== null && casos_est === pico ? 'pico' : undefined,
    }
  })
}

/**
 * Barras do popup de chuva: uma por dia, com o mais chuvoso em destaque.
 *
 * Exemplo: `barrasDeChuva(previsao.slice(0, 7))`
 */
export function barrasDeChuva(dias: DiaPrevisao[]): BarraGrafico[] {
  const pico = diaMaisChuvoso(dias)
  return dias.map((dia) => ({
    chave: dia.data,
    valor: dia.precip_mm,
    texto: dia.precip_mm === null ? '–' : formatarNumero(dia.precip_mm, 1),
    eixo: [diaDaSemana(dia.data), formatarDiaMes(dia.data), formatarGraus(dia.temp_max, '°')],
    dica: [
      `${diaDaSemana(dia.data)} ${formatarDiaMes(dia.data)}`,
      formatarMm(dia.precip_mm),
      `${formatarGraus(dia.temp_min, '°')} a ${formatarGraus(dia.temp_max, '°')}`,
    ],
    tom: dia === pico ? 'chuva-pico' : 'chuva',
    etiqueta: dia === pico ? 'pico' : undefined,
  }))
}

/**
 * Barras do card de chuva, com a mesma medida em mm da dica do popup.
 *
 * Exemplo: `miniBarrasDeChuva(previsao.slice(0, 7))[0].dica` devolve `'05/12 · 16,8 mm'`
 */
export function miniBarrasDeChuva(dias: DiaPrevisao[]): MiniBarra[] {
  const pico = diaMaisChuvoso(dias)
  return dias.map((dia) => ({
    valor: dia.precip_mm,
    cor: 'var(--chuva)',
    apagada: dia !== pico,
    dica: `${formatarDiaMes(dia.data)} · ${formatarMm(dia.precip_mm)}`,
  }))
}

const formatarMm = (mm: number | null) => (mm === null ? 'sem dado' : `${formatarNumero(mm, 1)} mm`)

const formatarGraus = (graus: number | null, unidade: string) =>
  graus === null ? '–' : `${formatarNumero(graus)}${unidade}`

/**
 * Os três números do popup de casos. Quando a semana atual é o próprio pico, o segundo diz
 * "recorde" em vez de repetir o mesmo número.
 *
 * Exemplo: `fatosDeCasos(alerta)[1].valor` devolve `'recorde'`
 */
export function fatosDeCasos(alerta: Alerta): Fato[] {
  const semanas = serieSemanas(alerta)
  const pico = maiorValor(semanas.map(({ casos_est }) => casos_est))
  const recorde = pico !== null && alerta.casos_est === pico
  return [
    {
      valor: formatarNumero(alerta.casos_est),
      rotulo: `casos estimados na ${formatarSemana(alerta.se)}`,
    },
    recorde
      ? { valor: 'recorde', rotulo: `maior número das ${semanas.length} semanas` }
      : { valor: formatarNumero(pico), rotulo: 'pico do período' },
    { valor: formatarNumero(alerta.rt, 2), rotulo: 'Rt · acima de 1 = crescendo' },
  ]
}

/**
 * Os três números do popup de chuva: total, pico e máxima prevista.
 *
 * Exemplo: `fatosDeChuva(previsao.slice(0, 7))[2].valor` devolve `'30 °C'`
 */
export function fatosDeChuva(dias: DiaPrevisao[]): Fato[] {
  const pico = diaMaisChuvoso(dias)
  const total = dias.reduce((soma, { precip_mm }) => soma + (precip_mm ?? 0), 0)
  return [
    {
      valor: dias.length ? `${formatarNumero(total, 1)} mm` : 'sem dado',
      rotulo: `previstos em ${pluralizar(dias.length, 'dia', 'dias')}`,
    },
    {
      valor: pico ? `${formatarNumero(pico.precip_mm, 1)} mm` : 'sem dado',
      rotulo: pico ? `no pico, em ${formatarDiaMes(pico.data)}` : 'no pico',
    },
    {
      valor: formatarGraus(maiorValor(dias.map(({ temp_max }) => temp_max)), ' °C'),
      rotulo: 'máxima prevista',
    },
  ]
}

/**
 * Média do período para a linha tracejada; null quando nenhum valor veio ou todos são zero
 * (a linha ficaria em cima do eixo, sem dizer nada).
 *
 * Exemplo: `mediaDoGrafico([40, 50], 0, 'casos')` devolve `{ valor: 45, texto: 'média 45 casos' }`
 */
export function mediaDoGrafico(
  valores: (number | null)[],
  casas: number,
  unidade: string,
): { valor: number; texto: string } | null {
  const valor = calcularMedia(valores)
  if (!valor) return null
  return { valor, texto: `média ${formatarNumero(valor, casas)} ${unidade}` }
}
