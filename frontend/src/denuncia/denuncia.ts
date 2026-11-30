import type { Coordenada } from '../agente/geo'

// Limite do POST /denuncias no CONTRATO_API.md.
export const MAX_DESCRICAO = 500

// Sem nome, telefone, e-mail ou CPF: a denúncia é anônima por desenho (LGPD e regra do grupo).
export type Denuncia = { descricao: string; foto: Blob | null }

export const DENUNCIA_VAZIA: Denuncia = { descricao: '', foto: null }

/**
 * O que falta ou passou do limite antes de enviar, em frases para o morador. Lista vazia = pode enviar.
 *
 * Exemplo: `validarDenuncia(DENUNCIA_VAZIA)` devolve `['Conte o que você viu.']`
 */
export function validarDenuncia(denuncia: Denuncia): string[] {
  const descricao = denuncia.descricao.trim()
  if (!descricao) return ['Conte o que você viu.']
  if (descricao.length > MAX_DESCRICAO) {
    return [`A descrição tem ${descricao.length} caracteres; o limite é ${MAX_DESCRICAO}.`]
  }
  return []
}

/**
 * Monta o multipart do POST /denuncias com os nomes de campo do CONTRATO_API.md.
 * `cd_setor`, `origem` e a data não vão: a API calcula.
 *
 * Exemplo: `await enviarDenuncia(http, montarFormDenuncia(denuncia, posicao))`
 */
export function montarFormDenuncia(denuncia: Denuncia, posicao: Coordenada): FormData {
  const form = new FormData()
  form.append('lat', String(posicao.lat))
  form.append('lon', String(posicao.lon))
  form.append('descricao', denuncia.descricao.trim())
  if (denuncia.foto) form.append('foto', denuncia.foto, 'denuncia.jpg')
  return form
}
