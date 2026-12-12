import type { PlanoSemana, SetorDoPlano } from '../api/types'
import { pluralizar } from '../painel/setor'
import {
  formatarData,
  formatarPrioridade,
  textoAlerta,
  textoDiasSemVistoria,
  textoUrgencia,
} from './formatos'
import { pontosDaEquipe, setoresDaEquipe, type PontoVencido } from './pontosDoPlano'

const TITULO = '*Denguard | Plano da semana*'
const MUNICIPIO = 'Birigui'

/**
 * Texto de uma equipe para colar no WhatsApp: setores em ordem de prioridade com os motivos, os
 * pontos estratégicos vencidos dos setores dela e o link da tela do agente.
 *
 * Exemplo: `formatarPlanoWhatsapp(plano, 1, cruzarPontosVencidos(plano, pontos), 'https://x/agente')`
 */
export function formatarPlanoWhatsapp(
  plano: PlanoSemana,
  equipe: number,
  pontos: PontoVencido[],
  urlAgente: string,
): string {
  return [
    TITULO,
    `Equipe ${equipe} | ${MUNICIPIO} | ${formatarData(plano.data_referencia)}`,
    `Alerta da cidade: ${textoAlerta(plano)}`,
    '',
    '*Setores (em ordem de prioridade)*',
    ...linhasSetores(setoresDaEquipe(plano, equipe)),
    '',
    ...blocoPontos(pontosDaEquipe(plano, equipe, pontos)),
    `Registrar cada visita em: ${urlAgente}`,
  ].join('\n')
}

/**
 * Texto do plano inteiro para o WhatsApp: todas as equipes e todos os pontos vencidos.
 *
 * Exemplo: `formatarPlanoCompletoWhatsapp(plano, cruzarPontosVencidos(plano, null), 'https://x/agente')`
 */
export function formatarPlanoCompletoWhatsapp(
  plano: PlanoSemana,
  pontos: PontoVencido[],
  urlAgente: string,
): string {
  return [
    TITULO,
    `Plano completo | ${MUNICIPIO} | ${formatarData(plano.data_referencia)}`,
    `Alerta da cidade: ${textoAlerta(plano)}`,
    `Urgência ${textoUrgencia(plano)} | ${resumoEquipes(plano)}`,
    '',
    ...plano.equipes.flatMap(({ equipe }) => blocoEquipe(plano, equipe)),
    ...blocoPontos(pontos),
    `Registrar cada visita em: ${urlAgente}`,
  ].join('\n')
}

function resumoEquipes(plano: PlanoSemana): string {
  const equipes = pluralizar(plano.equipes.length, 'equipe', 'equipes')
  const denuncias = pluralizar(
    plano.denuncias_pendentes,
    'denúncia pendente',
    'denúncias pendentes',
  )
  return `${equipes} | ${denuncias}`
}

function blocoEquipe(plano: PlanoSemana, equipe: number): string[] {
  return [
    `*Equipe ${equipe} | setores em ordem de prioridade*`,
    ...linhasSetores(setoresDaEquipe(plano, equipe)),
    '',
  ]
}

function linhasSetores(setores: SetorDoPlano[]): string[] {
  return setores.flatMap(({ rotulo, prioridade, motivos }, indice) => {
    const linha = `${indice + 1}. ${rotulo} | prioridade ${formatarPrioridade(prioridade)}`
    return motivos.length > 0 ? [linha, `   Motivos: ${motivos.join('; ')}`] : [linha]
  })
}

function blocoPontos(pontos: PontoVencido[]): string[] {
  if (pontos.length === 0) return []
  return ['*Pontos estratégicos com vistoria vencida*', ...pontos.map(linhaPonto), '']
}

function linhaPonto({ nome, endereco, diasSemVistoria }: PontoVencido): string {
  const local = endereco ? `${nome}, ${endereco}` : nome
  return `- ${local} (${textoDiasSemVistoria(diasSemVistoria)})`
}
