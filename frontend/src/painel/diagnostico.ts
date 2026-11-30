import type { SetorProps } from '../api/types'
import { formatarIndice, formatarPercentual } from './setor'

// Mesmo corte da coluna motivos da view prioridade_setor: componente acima de 0,6 vira motivo.
const CORTE_MOTIVO = 0.6
// Abaixo disso a view mostra contagem em vez de porcentagem, que engana em amostra pequena.
const AMOSTRA_MINIMA = 20

export type Componente = {
  chave: 'c_risco' | 'c_sem_cobertura' | 'c_foco' | 'c_pe'
  nome: string
  peso: number
}

// Pesos da view prioridade_setor (docs/db/02_view_prioridade_setor.sql).
export const COMPONENTES: Componente[] = [
  { chave: 'c_risco', nome: 'Risco estrutural', peso: 0.4 },
  { chave: 'c_sem_cobertura', nome: 'Falta de vistoria', peso: 0.3 },
  { chave: 'c_foco', nome: 'Focos', peso: 0.2 },
  { chave: 'c_pe', nome: 'Pontos estratégicos vencidos', peso: 0.1 },
]

const plural = (quantidade: number, singular: string, plural: string) =>
  `${quantidade} ${quantidade === 1 ? singular : plural}`

/**
 * Motivos do setor: os que a API manda (coluna motivos da view) ou, se ainda não vierem,
 * os calculados aqui com a mesma regra.
 *
 * Exemplo: `motivosDoSetor(setor)` devolve `['risco estrutural alto (0,90)', 'ponto cego']`
 */
export function motivosDoSetor(setor: SetorProps): string[] {
  return setor.motivos ?? motivos(setor)
}

/**
 * Reproduz a coluna motivos da view prioridade_setor (docs/db/02_view_prioridade_setor.sql),
 * com os mesmos textos. Reserva para quando a API ainda não repassa o campo.
 *
 * Exemplo: `motivos(setor)` devolve `['risco estrutural alto (0,90)', 'ponto cego']`
 */
export function motivos(setor: SetorProps): string[] {
  const lista: string[] = []
  if (setor.risco_estrutural > CORTE_MOTIVO) {
    lista.push(`risco estrutural alto (${formatarIndice(setor.risco_estrutural)})`)
  }
  if (setor.c_sem_cobertura > CORTE_MOTIVO) lista.push(motivoCobertura(setor))
  if (!setor.foco_estimado && setor.c_foco > CORTE_MOTIVO) lista.push(motivoFoco(setor))
  if (setor.ponto_cego) lista.push('ponto cego')
  if (setor.pe_vencidos > 0) {
    lista.push(
      plural(setor.pe_vencidos, 'ponto estratégico vencido', 'pontos estratégicos vencidos'),
    )
  }
  return lista
}

function motivoCobertura(setor: SetorProps): string {
  const trabalhados = setor.imoveis_trabalhados_30d
  if (trabalhados === 0) return 'sem vistoria nos últimos 30 dias'
  if (trabalhados < AMOSTRA_MINIMA)
    return `cobertura baixa (${trabalhados} de ${setor.domicilios} domicílios)`
  return `cobertura baixa nos últimos 30 dias (${formatarPercentual(setor.cobertura_30d)})`
}

function motivoFoco(setor: SetorProps): string {
  const trabalhados = setor.imoveis_trabalhados_30d
  if (trabalhados < AMOSTRA_MINIMA) {
    return `foco em ${setor.imoveis_com_foco_30d} de ${plural(trabalhados, 'imóvel vistoriado', 'imóveis vistoriados')}`
  }
  const indice = ((setor.indice_foco_30d ?? 0) * 100).toFixed(1).replace('.', ',')
  return `índice de foco alto (${indice}%)`
}

/**
 * O que a equipe deve fazer no setor, por template a partir dos componentes. Sem IA.
 *
 * Exemplo: `acoesSugeridas(setor)[0]` devolve `'Mandar equipe para a primeira vistoria...'`
 */
export function acoesSugeridas(setor: SetorProps): string[] {
  const acoes = [acaoCobertura(setor), acaoFoco(setor)].filter((acao): acao is string => !!acao)
  if (setor.pe_vencidos > 0) {
    acoes.push(
      `Vistoriar ${plural(setor.pe_vencidos, 'ponto estratégico vencido', 'pontos estratégicos vencidos')} (prazo de 15 dias).`,
    )
  }
  if (setor.denuncias_pendentes > 0) {
    acoes.push(
      `Atender ${plural(setor.denuncias_pendentes, 'denúncia pendente', 'denúncias pendentes')} de moradores.`,
    )
  }
  return acoes.length ? acoes : ['Manter a rotina de visitas do setor.']
}

function acaoCobertura(setor: SetorProps): string | null {
  if (setor.imoveis_trabalhados_30d === 0) {
    return 'Mandar equipe para a primeira vistoria: ninguém visitou o setor nos últimos 30 dias.'
  }
  if (setor.c_sem_cobertura <= CORTE_MOTIVO) return null
  return `Ampliar a vistoria: só ${formatarPercentual(setor.cobertura_30d)} dos imóveis foram visitados.`
}

function acaoFoco(setor: SetorProps): string | null {
  if (setor.foco_estimado || setor.c_foco <= CORTE_MOTIVO) return null
  return 'Fazer bloqueio: eliminar criadouros e revisitar os imóveis com foco.'
}
