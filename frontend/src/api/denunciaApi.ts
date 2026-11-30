import type { HttpClient } from './httpClient'

export type RespostaDenuncia = { id: number; cd_setor: string }

/**
 * Registra a denúncia do morador. A API calcula o setor pela localização e responde 422 fora
 * dos setores e 429 acima de 5 envios por minuto.
 *
 * Exemplo: `const { cd_setor } = await enviarDenuncia(http, montarFormDenuncia(denuncia, posicao))`
 */
export function enviarDenuncia(http: HttpClient, form: FormData): Promise<RespostaDenuncia> {
  return http.postForm<RespostaDenuncia>('/api/v1/denuncias', form)
}
