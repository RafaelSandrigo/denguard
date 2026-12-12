import type { PlanoSemana, Urgencia } from '../api/types'
import { formatarNumero, infoNivel, infoTendencia } from '../painel/alerta'
import { pluralizar } from '../painel/setor'

const DATA_BRASILIA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
})

const URGENCIAS: Record<Urgencia, string> = {
  baixa: 'baixa',
  moderada: 'moderada',
  alta: 'alta',
  critica: 'crítica',
}

/**
 * Data e hora ISO 8601 como dd/mm/aaaa no horário de Brasília.
 *
 * Exemplo: `formatarData('2026-11-30T01:00:00Z')` devolve `'29/11/2026'`
 */
export function formatarData(iso: string): string {
  return DATA_BRASILIA.format(new Date(iso))
}

/**
 * Prioridade com duas casas e vírgula decimal.
 *
 * Exemplo: `formatarPrioridade(0.8)` devolve `'0,80'`
 */
export function formatarPrioridade(prioridade: number): string {
  return formatarNumero(prioridade, 2)
}

/**
 * Nível, cor e tendência do alerta da cidade, ou o aviso de que não há alerta carregado.
 *
 * Exemplo: `textoAlerta(plano)` devolve `'nível 3 (laranja), tendência subindo'`
 */
export function textoAlerta({ alerta }: PlanoSemana): string {
  if (!alerta) return 'sem alerta carregado'
  const cor = infoNivel(alerta.nivel).nome.toLowerCase()
  const tendencia = infoTendencia(alerta.tendencia).texto.toLowerCase()
  return `nível ${alerta.nivel} (${cor}), tendência ${tendencia}`
}

/**
 * Urgência da semana por extenso, ou "sem alerta" quando a API manda null.
 *
 * Exemplo: `textoUrgencia(plano)` devolve `'alta'`
 */
export function textoUrgencia({ urgencia }: PlanoSemana): string {
  return urgencia ? URGENCIAS[urgencia] : 'sem alerta'
}

/**
 * Há quanto tempo o ponto está sem vistoria.
 *
 * Exemplo: `textoDiasSemVistoria(null)` devolve `'nunca vistoriado'`
 */
export function textoDiasSemVistoria(dias: number | null): string {
  if (dias === null) return 'nunca vistoriado'
  return `${pluralizar(dias, 'dia', 'dias')} sem vistoria`
}

/**
 * Linha dos pontos vencidos que não foram localizados: só a contagem, sem nome nem endereço.
 *
 * Exemplo: `textoAConfirmar(2)` devolve `'2 pontos estratégicos a confirmar em campo nos setores desta semana'`
 */
export function textoAConfirmar(quantidade: number): string {
  const pontos = pluralizar(quantidade, 'ponto estratégico', 'pontos estratégicos')
  return `${pontos} a confirmar em campo nos setores desta semana`
}
