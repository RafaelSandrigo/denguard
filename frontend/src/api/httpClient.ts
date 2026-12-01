// Interface fina sobre o fetch: os módulos de API dependem dela, não do fetch global,
// para que os testes injetem um fake (docs/convencoes.md#dependências).
export interface HttpClient {
  getJson<T>(path: string): Promise<T>
  postForm<T>(path: string, form: FormData): Promise<T>
}

// Erros de validação por campo, como a API manda em `campos` (CONTRATO_API.md#erros).
export type CamposComErro = Record<string, string[]>

export class HttpRequestError extends Error {
  readonly status: number
  readonly campos: CamposComErro

  constructor(
    path: string,
    status: number,
    method = 'GET',
    detalhe?: string,
    campos: CamposComErro = {},
  ) {
    super(detalhe ?? `${method} ${path} falhou com HTTP ${status}; esperado 2xx`)
    this.name = 'HttpRequestError'
    this.status = status
    this.campos = campos
  }
}

type CorpoErro = { mensagem?: string; campos?: CamposComErro }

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

  // O Content-Type fica com o navegador: ele gera o boundary do multipart.
  async postForm<T>(path: string, form: FormData): Promise<T> {
    const response = await fetch(path, {
      method: 'POST',
      body: form,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw await erroDaResposta(path, response)
    return (await response.json()) as T
  }
}

// A API devolve { erro, mensagem, campos } (CONTRATO_API.md#erros). A mensagem é técnica
// ("Dados inválidos: lat, lon."); a tela traduz pelos campos em mensagemParaUsuario.
async function erroDaResposta(path: string, response: Response): Promise<HttpRequestError> {
  const corpo = (await response.json().catch(() => ({}))) as CorpoErro
  return new HttpRequestError(path, response.status, 'POST', corpo.mensagem, corpo.campos)
}
