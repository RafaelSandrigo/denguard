import type { HttpClient } from './httpClient'

export type HealthStatus = {
  status: string
  database: string
  postgis: string | null
}

/**
 * Consulta o estado da API, do banco e do PostGIS.
 *
 * Exemplo: `const health = await fetchHealthStatus(new FetchHttpClient())`
 */
export function fetchHealthStatus(http: HttpClient): Promise<HealthStatus> {
  return http.getJson<HealthStatus>('/api/v1/health')
}
