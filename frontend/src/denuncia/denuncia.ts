import type { Coordenada } from '../agente/geo'

// Limite do POST /denuncias no CONTRATO_API.md.
export const MAX_DESCRICAO = 500

// Sem nome, telefone, e-mail ou CPF: a denúncia é anônima por desenho (LGPD e regra do grupo).
// `site` é o honeypot (ver CampoArmadilha): o morador nunca o preenche, então segue vazio.
export type Denuncia = { descricao: string; foto: Blob | null; site: string }

export const DENUNCIA_VAZIA: Denuncia = { descricao: '', foto: null, site: '' }

export const AGRADECIMENTO_NOVA = 'Obrigado! A vigilância vai incluir este local nas visitas.'
export const AGRADECIMENTO_DUPLICADA =
  'Já recebemos uma denúncia neste local. Obrigado, a equipe já foi avisada.'

/**
 * Texto de agradecimento: diferente quando a API já tinha uma denúncia pendente perto do ponto.
 *
 * Exemplo: `textoAgradecimento(true)` devolve `AGRADECIMENTO_DUPLICADA`
 */
export function textoAgradecimento(duplicada: boolean): string {
  return duplicada ? AGRADECIMENTO_DUPLICADA : AGRADECIMENTO_NOVA
}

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
 * `cd_setor`, `origem` e a data não vão: a API calcula. O `site` (honeypot) vai sempre, vazio para gente
 * de verdade; a API descarta a denúncia quando ele chega preenchido.
 *
 * Exemplo: `await enviarDenuncia(http, montarFormDenuncia(denuncia, posicao))`
 */
export function montarFormDenuncia(denuncia: Denuncia, posicao: Coordenada): FormData {
  const form = new FormData()
  form.append('lat', String(posicao.lat))
  form.append('lon', String(posicao.lon))
  form.append('descricao', denuncia.descricao.trim())
  form.append('site', denuncia.site)
  if (denuncia.foto) form.append('foto', denuncia.foto, 'denuncia.jpg')
  return form
}
