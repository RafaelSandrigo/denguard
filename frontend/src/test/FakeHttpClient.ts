import type { HttpClient } from '../api/httpClient'

// Fake nomeado para os testes: responde a partir de um mapa caminho -> corpo e registra as chamadas.
export class FakeHttpClient implements HttpClient {
  readonly requestedPaths: string[] = []
  readonly sentForms: FormData[] = []

  private readonly responsesByPath: Record<string, unknown>

  constructor(responsesByPath: Record<string, unknown>) {
    this.responsesByPath = responsesByPath
  }

  async getJson<T>(path: string): Promise<T> {
    this.requestedPaths.push(path)
    return this.responder<T>(path)
  }

  async postForm<T>(path: string, form: FormData): Promise<T> {
    this.requestedPaths.push(path)
    this.sentForms.push(form)
    return this.responder<T>(path)
  }

  private responder<T>(path: string): T {
    if (!(path in this.responsesByPath)) {
      throw new Error(
        `FakeHttpClient: sem resposta para "${path}"; cadastrados: ${Object.keys(this.responsesByPath).join(', ') || '(nenhum)'}`,
      )
    }
    return this.responsesByPath[path] as T
  }
}
