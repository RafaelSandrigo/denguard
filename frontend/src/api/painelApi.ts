import type { HttpClient } from './httpClient'
import type { Alerta, SetoresCollection, SetorProps } from './types'

/**
 * Os setores mais prioritários, sem geometria, em ordem de ranking.
 *
 * Exemplo: `const top10 = await fetchRanking(new FetchHttpClient())`
 */
export function fetchRanking(http: HttpClient, limite = 10): Promise<SetorProps[]> {
  return http.getJson<SetorProps[]>(`/api/v1/ranking?limite=${limite}`)
}

/**
 * Setores de risco alto quase sem vistoria, do maior risco estrutural para o menor.
 *
 * Exemplo: `const cegos = await fetchPontosCegos(new FetchHttpClient())`
 */
export function fetchPontosCegos(http: HttpClient): Promise<SetorProps[]> {
  return http.getJson<SetorProps[]>('/api/v1/pontos-cegos')
}

/**
 * Setores com a prioridade da view prioridade_setor, em GeoJSON.
 *
 * Exemplo: `const setores = await fetchSetores(new FetchHttpClient())`
 */
export function fetchSetores(http: HttpClient): Promise<SetoresCollection> {
  return http.getJson<SetoresCollection>('/api/v1/setores')
}

/**
 * Alerta da semana mais recente (view alerta_atual), com 12 semanas de histórico e a previsão do tempo.
 *
 * Exemplo: `const { nivel, tendencia } = await fetchAlerta(new FetchHttpClient())`
 */
export function fetchAlerta(http: HttpClient): Promise<Alerta> {
  return http.getJson<Alerta>('/api/v1/alerta')
}
