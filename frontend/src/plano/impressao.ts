import type { HttpClient } from '../api/httpClient'
import { fetchPlanoSemana, fetchPontosEstrategicos } from '../api/painelApi'
import type { PlanoSemana } from '../api/types'
import type { ParametrosPlano } from '../painel/usePlanoSemana'
import { cruzarPontosVencidos, type PontoVencido } from './pontosDoPlano'

const PADRAO: ParametrosPlano = { equipes: 4, setoresPorEquipe: 4 }
const MINIMO = 1
const MAXIMO = 10

export type DadosImpressao = { plano: PlanoSemana; pontos: PontoVencido[] }

/**
 * Equipes e setores por equipe da query string da rota /plano/imprimir. Valor ausente ou fora de
 * 1 a 10 (o que a API aceita) volta ao padrão de 4 × 4.
 *
 * Exemplo: `parametrosDaBusca('?equipes=3&setores_por_equipe=2')` devolve `{ equipes: 3, setoresPorEquipe: 2 }`
 */
export function parametrosDaBusca(busca: string): ParametrosPlano {
  const query = new URLSearchParams(busca)
  return {
    equipes: inteiroOuPadrao(query.get('equipes'), PADRAO.equipes),
    setoresPorEquipe: inteiroOuPadrao(query.get('setores_por_equipe'), PADRAO.setoresPorEquipe),
  }
}

/**
 * Caminho da versão para imprimir do plano com os mesmos parâmetros. Mantém o `?mock` da tela
 * atual, para a impressão usar os mesmos dados.
 *
 * Exemplo: `urlImpressao({ equipes: 4, setoresPorEquipe: 3 }, '?mock')` devolve `'/plano/imprimir?equipes=4&setores_por_equipe=3&mock'`
 */
export function urlImpressao(parametros: ParametrosPlano, buscaAtual: string): string {
  const query = `equipes=${parametros.equipes}&setores_por_equipe=${parametros.setoresPorEquipe}`
  const mock = new URLSearchParams(buscaAtual).has('mock') ? '&mock' : ''
  return `/plano/imprimir?${query}${mock}`
}

/**
 * Parâmetros que geraram um plano, lidos do próprio plano.
 *
 * Exemplo: `parametrosDoPlano(plano)` devolve `{ equipes: 4, setoresPorEquipe: 4 }`
 */
export function parametrosDoPlano(plano: PlanoSemana): ParametrosPlano {
  return {
    equipes: plano.equipes.length,
    setoresPorEquipe: plano.equipes[0]?.setores.length ?? PADRAO.setoresPorEquipe,
  }
}

/**
 * Plano e pontos estratégicos para a impressão. Se os pontos falharem, o plano sai assim mesmo e
 * os vencidos saem sem endereço.
 *
 * Exemplo: `const { plano, pontos } = await carregarImpressao(http, { equipes: 4, setoresPorEquipe: 4 })`
 */
export async function carregarImpressao(
  http: HttpClient,
  parametros: ParametrosPlano,
): Promise<DadosImpressao> {
  const [plano, pontos] = await Promise.all([
    fetchPlanoSemana(http, parametros.equipes, parametros.setoresPorEquipe),
    fetchPontosEstrategicos(http).catch(() => null),
  ])
  return { plano, pontos: cruzarPontosVencidos(plano, pontos) }
}

/**
 * Abre a janela de impressão só depois que as fontes da página terminaram de carregar.
 *
 * Exemplo: `await imprimirQuandoPronto(document.fonts, () => window.print())`
 */
export async function imprimirQuandoPronto(
  fontes: { ready: Promise<unknown> },
  imprimir: () => void,
): Promise<void> {
  await fontes.ready
  imprimir()
}

function inteiroOuPadrao(valor: string | null, padrao: number): number {
  const numero = Number(valor)
  if (valor === null || !Number.isInteger(numero)) return padrao
  return numero >= MINIMO && numero <= MAXIMO ? numero : padrao
}
