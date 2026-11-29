// Interface fina sobre o fetch: os módulos de API dependem dela, não do fetch global,
// para que os testes injetem um fake (docs/convencoes.md#dependências).
export interface HttpClient {
  getJson<T>(path: string): Promise<T>
}

export class HttpRequestError extends Error {
  constructor(path: string, status: number) {
    super(`GET ${path} falhou com HTTP ${status}; esperado 2xx`)
    this.name = 'HttpRequestError'
  }
}

/**
 * Cliente HTTP da SPA, sobre o fetch do navegador (mesma origem da API).
 *
 * Exemplo: `await new FetchHttpClient().getJson<Health>('/api/v1/health')`
 */
export class FetchHttpClient implements HttpClient {
  async getJson<T>(path: string): Promise<T> {
    const response = await fetch(path, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new HttpRequestError(path, response.status)
    return (await response.json()) as T
  }
}
