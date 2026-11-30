import type { HttpClient } from './httpClient'
import type { Alerta, SetoresCollection } from './types'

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
