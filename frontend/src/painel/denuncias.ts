import type { DenunciaProps } from '../api/types'

// A API grava em UTC; a vigilância lê no horário de Birigui (uma denúncia das 22h não vira "amanhã").
const DIA_MES = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

/**
 * Dia e mês em que a denúncia foi aberta, no fuso de Birigui.
 *
 * Exemplo: `dataDenuncia('2026-11-18T01:00:00Z')` devolve `'17/11'`
 */
export function dataDenuncia(criadoEm: string): string {
  const data = new Date(criadoEm)
  if (Number.isNaN(data.getTime())) {
    throw new RangeError(
      `criado_em "${criadoEm}" fora do esperado (ISO 8601, ex.: 2026-11-17T15:59:56Z)`,
    )
  }
  return DIA_MES.format(data)
}

/**
 * Linha de detalhe da dica da denúncia: quando foi aberta e se veio com foto.
 *
 * Exemplo: `detalheDenuncia(denuncia)` devolve `'aberta em 17/11 · com foto'`
 */
export function detalheDenuncia(denuncia: DenunciaProps): string {
  const partes = [`aberta em ${dataDenuncia(denuncia.criado_em)}`]
  if (denuncia.tem_foto) partes.push('com foto')
  return partes.join(' · ')
}
