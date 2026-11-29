import type { HttpClient } from '../api/httpClient'

// Fake nomeado para os testes: responde a partir de um mapa caminho -> corpo e registra as chamadas.
export class FakeHttpClient implements HttpClient {
  readonly requestedPaths: string[] = []

  private readonly responsesByPath: Record<string, unknown>

  constructor(responsesByPath: Record<string, unknown>) {
    this.responsesByPath = responsesByPath
  }

  async getJson<T>(path: string): Promise<T> {
    this.requestedPaths.push(path)
    if (!(path in this.responsesByPath)) {
      throw new Error(
        `FakeHttpClient: sem resposta para "${path}"; cadastrados: ${Object.keys(this.responsesByPath).join(', ') || '(nenhum)'}`,
      )
    }
    return this.responsesByPath[path] as T
  }
}
