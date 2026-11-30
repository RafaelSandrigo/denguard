import type { HttpClient } from './httpClient'

/**
 * Manda para a API real só os caminhos que o backend já implementa e responde o resto com o mock.
 * Serve para integrar um endpoint por vez; quando todos existirem, main.tsx usa só o FetchHttpClient.
 *
 * Exemplo: `new ClienteHibrido(new FetchHttpClient(), new MockHttpClient(), ['/api/v1/setores'])`
 */
export class ClienteHibrido implements HttpClient {
  private readonly real: HttpClient
  private readonly mock: HttpClient
  private readonly rotasReais: string[]

  constructor(real: HttpClient, mock: HttpClient, rotasReais: string[]) {
    this.real = real
    this.mock = mock
    this.rotasReais = rotasReais
  }

  getJson<T>(path: string): Promise<T> {
    return this.escolher(path).getJson<T>(path)
  }

  postForm<T>(path: string, form: FormData): Promise<T> {
    return this.escolher(path).postForm<T>(path, form)
  }

  // Compara só o caminho, sem a query: '/api/v1/ranking?limite=10' é da rota '/api/v1/ranking'.
  private escolher(path: string): HttpClient {
    const caminho = path.split('?')[0]
    return this.rotasReais.includes(caminho) ? this.real : this.mock
  }
}
