import type { RespostaVisita } from '../api/agenteApi'
import type { SetorProps } from '../api/types'
import type { Coordenada } from './geo'

/**
 * Setor com o ranking e a prioridade que o POST /visitas devolveu, quando a resposta é dele.
 * Assim a tela não mostra a posição de antes da visita sem baixar o /setores inteiro de novo
 * no celular.
 *
 * Exemplo: `comPosicaoAtualizada(setor, resposta).ranking` devolve `resposta.setor.ranking`
 */
export function comPosicaoAtualizada(
  setor: SetorProps,
  resposta: RespostaVisita | null,
): SetorProps {
  if (!resposta || resposta.cd_setor !== setor.cd_setor) return setor
  return { ...setor, ...resposta.setor }
}

export type TipoImovel =
  'residencia' | 'comercio' | 'terreno_baldio' | 'ponto_estrategico' | 'outro'
export type Situacao = 'trabalhado' | 'fechado' | 'recusado'
export type TipoDeposito = 'A1' | 'A2' | 'B' | 'C' | 'D1' | 'D2' | 'E'

export type Foco = { tipo_deposito: TipoDeposito | null; quantidade: number; foto: Blob | null }

export type Visita = {
  agente: string
  tipo_imovel: TipoImovel | null
  situacao: Situacao | null
  tem_foco: boolean | null
  ponto_estrategico_id: number | null
  foco: Foco
}

export const VISITA_VAZIA: Visita = {
  agente: '',
  tipo_imovel: null,
  situacao: null,
  tem_foco: null,
  ponto_estrategico_id: null,
  foco: { tipo_deposito: null, quantidade: 1, foto: null },
}

/**
 * Se a visita registra foco. Foco só existe em imóvel trabalhado: fechado ou recusado não foi
 * vistoriado por dentro (regra de coerência do POST /visitas, que responde 422).
 *
 * Exemplo: `comFoco({ ...visita, situacao: 'fechado', tem_foco: true })` devolve `false`
 */
export function comFoco(visita: Visita): boolean {
  return visita.situacao === 'trabalhado' && visita.tem_foco === true
}

/**
 * Troca a situação mantendo a visita coerente: fechado ou recusado zera o foco ("Não"), e voltar
 * para trabalhado pede a resposta de novo, em vez de herdar o "Não" automático.
 *
 * Exemplo: `comSituacao(visita, 'fechado').tem_foco` devolve `false`
 */
export function comSituacao(visita: Visita, situacao: Situacao): Visita {
  if (situacao !== 'trabalhado') return { ...visita, situacao, tem_foco: false }
  if (visita.situacao === 'trabalhado') return visita
  return { ...visita, situacao, tem_foco: null }
}

/**
 * Tira o ponto estratégico escolhido quando ele não está mais entre os próximos: o local pode
 * mudar depois da escolha, e a visita não pode sair com um ponto de outro lugar.
 *
 * Exemplo: `semPontoForaDoRaio(visita, []).ponto_estrategico_id` devolve `null`
 */
export function semPontoForaDoRaio(visita: Visita, proximos: { id: number }[]): Visita {
  if (proximos.some(({ id }) => id === visita.ponto_estrategico_id)) return visita
  return { ...visita, ponto_estrategico_id: null }
}

/**
 * O que falta preencher antes de enviar, em frases para mostrar ao agente. Lista vazia = pode enviar.
 *
 * Exemplo: `validarVisita(VISITA_VAZIA)` devolve `['Informe seu código de agente.', ...]`
 */
export function validarVisita(visita: Visita): string[] {
  const faltas: string[] = []
  if (!visita.agente.trim()) faltas.push('Informe seu código de agente.')
  if (!visita.tipo_imovel) faltas.push('Escolha o tipo de imóvel.')
  if (!visita.situacao) faltas.push('Escolha a situação da visita.')
  if (visita.situacao === 'trabalhado' && visita.tem_foco === null) {
    faltas.push('Diga se encontrou foco.')
  }
  if (visita.tipo_imovel === 'ponto_estrategico' && !visita.ponto_estrategico_id) {
    faltas.push('Escolha qual ponto estratégico foi vistoriado.')
  }
  if (comFoco(visita) && !visita.foco.tipo_deposito) {
    faltas.push('Escolha o tipo de depósito do foco.')
  }
  return faltas
}

/**
 * Monta o multipart do POST /visitas com os nomes de campo do CONTRATO_API.md.
 * `visitado_em`, `cd_setor` e `origem` não vão: a API calcula.
 *
 * Exemplo: `await enviarVisita(http, montarFormVisita(visita, posicao))`
 */
export function montarFormVisita(visita: Visita, posicao: Coordenada): FormData {
  const form = new FormData()
  form.append('lat', String(posicao.lat))
  form.append('lon', String(posicao.lon))
  form.append('agente', visita.agente.trim())
  form.append('tipo_imovel', visita.tipo_imovel ?? '')
  form.append('situacao', visita.situacao ?? '')
  form.append('tem_foco', comFoco(visita) ? '1' : '0')
  if (visita.tipo_imovel === 'ponto_estrategico' && visita.ponto_estrategico_id) {
    form.append('ponto_estrategico_id', String(visita.ponto_estrategico_id))
  }
  if (comFoco(visita)) anexarFoco(form, visita.foco)
  return form
}

function anexarFoco(form: FormData, foco: Foco): void {
  form.append('focos[0][tipo_deposito]', foco.tipo_deposito ?? '')
  form.append('focos[0][quantidade]', String(foco.quantidade))
  if (foco.foto) form.append('focos[0][foto]', foco.foto, 'foco.jpg')
}
