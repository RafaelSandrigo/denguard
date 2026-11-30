import type { HttpClient } from './httpClient'

export type RespostaVisita = {
  id: number
  cd_setor: string
  setor: { ranking: number; prioridade: number }
}

/**
 * Registra a visita do agente. A API calcula o setor e a data e devolve o novo ranking do setor.
 *
 * Exemplo: `const { setor } = await enviarVisita(http, montarFormVisita(visita, posicao))`
 */
export function enviarVisita(http: HttpClient, form: FormData): Promise<RespostaVisita> {
  return http.postForm<RespostaVisita>('/api/v1/visitas', form)
}
