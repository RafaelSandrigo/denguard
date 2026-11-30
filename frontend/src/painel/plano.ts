import type { PlanoSemana, Urgencia } from '../api/types'
import { formatarSemana } from './alerta'
import { pluralizar } from './setor'

const URGENCIAS: Record<Urgencia, string> = {
  baixa: 'Urgência baixa',
  moderada: 'Urgência moderada',
  alta: 'Urgência alta',
  critica: 'Urgência crítica',
}

/**
 * Linha de resumo do plano: urgência pelo alerta, semana epidemiológica e denúncias pendentes.
 * Sem alerta carregado a API manda o plano assim mesmo, com alerta e urgência nulos.
 *
 * Exemplo: `resumoPlano(plano)` devolve `'Urgência alta · alerta nível 3, subindo · SE 46/2026'`
 */
export function resumoPlano(plano: PlanoSemana): string {
  const partes = [
    plano.alerta && plano.urgencia
      ? `${URGENCIAS[plano.urgencia]} · alerta nível ${plano.alerta.nivel}, ${plano.alerta.tendencia}`
      : 'Sem alerta carregado',
  ]
  if (plano.semana !== null) partes.push(formatarSemana(plano.semana))
  if (plano.denuncias_pendentes > 0) {
    partes.push(pluralizar(plano.denuncias_pendentes, 'denúncia pendente', 'denúncias pendentes'))
  }
  return partes.join(' · ')
}

/**
 * Classe CSS da faixa de resumo, pela urgência; cinza quando não há alerta.
 *
 * Exemplo: `classeUrgencia(plano)` devolve `'urgencia urgencia--alta'`
 */
export function classeUrgencia(plano: PlanoSemana): string {
  return `urgencia urgencia--${plano.urgencia ?? 'sem-alerta'}`
}
