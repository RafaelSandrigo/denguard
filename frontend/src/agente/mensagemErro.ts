import { type CamposComErro, HttpRequestError } from '../api/httpClient'

// Textos para quem está na rua com o celular (agente ou morador): o que aconteceu e o que fazer,
// sem nome de campo nem formato técnico. O detalhe técnico continua no erro, para depuração.
export const SEM_LOCALIZACAO =
  'Não conseguimos a sua localização. Ligue o GPS do celular e toque em "Atualizar localização".'
export const FORA_DA_AREA =
  'Sua localização está fora da área atendida (Birigui). Se você está na cidade, toque em "Atualizar localização" e envie de novo.'
export const FOTO_RECUSADA = 'A foto não foi aceita. Tire outra foto ou envie sem foto.'
export const SEM_CONEXAO = 'Não foi possível enviar. Confira a internet do celular e tente de novo.'
const CONFIRA_FORMULARIO = 'Confira as respostas do formulário e tente de novo.'
const ERRO_SERVIDOR = 'O sistema está com problema agora. Tente de novo em alguns minutos.'

const MENSAGENS_POR_STATUS: Record<number, string> = {
  413: 'A foto ficou grande demais. Tire outra foto ou envie sem foto.',
  429: 'Muitos envios em pouco tempo. Espere um pouco e tente de novo mais tarde.',
}

type Regra = { aceita: (campo: string) => boolean; mensagem: (detalhes: string[]) => string }

// Em ordem de importância: sem localização nada mais adianta, então ela vem primeiro.
const REGRAS: Regra[] = [
  {
    aceita: (campo) => campo === 'lat' || campo === 'lon',
    mensagem: (detalhes) => (detalhes.includes('obrigatório') ? SEM_LOCALIZACAO : FORA_DA_AREA),
  },
  {
    aceita: (campo) => campo === 'tem_foco' || campo === 'focos',
    mensagem: () =>
      'Foco só pode ser registrado em imóvel trabalhado. Mude a situação para "Trabalhado" ou responda "Não" em "Encontrou foco?".',
  },
  { aceita: (campo) => campo.endsWith('foto'), mensagem: () => FOTO_RECUSADA },
  {
    aceita: (campo) => /^focos\.\d+\.tipo_deposito$/.test(campo),
    mensagem: () => 'Escolha o tipo de depósito do foco.',
  },
  {
    aceita: (campo) => /^focos\.\d+\.quantidade$/.test(campo),
    mensagem: () => 'Confira a quantidade de depósitos com foco (de 1 a 999).',
  },
  {
    aceita: (campo) => campo === 'descricao',
    mensagem: () => 'Conte o que você viu, em até 500 caracteres.',
  },
  {
    aceita: (campo) => campo === 'agente',
    mensagem: () => 'Confira o seu código de agente (até 100 caracteres).',
  },
  {
    aceita: (campo) => campo === 'ponto_estrategico_id',
    mensagem: () => 'Este ponto estratégico não pode receber visita. Escolha outro.',
  },
  {
    aceita: (campo) => campo === 'denuncia_id',
    mensagem: () => 'Esta denúncia já foi vistoriada.',
  },
]

/**
 * Frase para a tela a partir do erro do envio: traduz o 422 pelos campos que a API apontou,
 * o 413 e o 429 pelo status, e falha de rede ou do servidor em texto simples.
 *
 * Exemplo: `mensagemParaUsuario(erroFora)` devolve `'Sua localização está fora da área atendida (Birigui)...'`
 */
export function mensagemParaUsuario(erro: unknown): string {
  if (!(erro instanceof HttpRequestError)) return SEM_CONEXAO
  if (erro.status === 422) return mensagemDeValidacao(erro.campos)
  return MENSAGENS_POR_STATUS[erro.status] ?? ERRO_SERVIDOR
}

function mensagemDeValidacao(campos: CamposComErro): string {
  const nomes = Object.keys(campos)
  const mensagens = REGRAS.flatMap(({ aceita, mensagem }) => {
    const casados = nomes.filter(aceita)
    return casados.length ? [mensagem(casados.flatMap((nome) => campos[nome]))] : []
  })
  const semRegra = nomes.some((nome) => !REGRAS.some(({ aceita }) => aceita(nome)))
  if (semRegra || mensagens.length === 0) mensagens.push(CONFIRA_FORMULARIO)
  return mensagens.join(' ')
}
