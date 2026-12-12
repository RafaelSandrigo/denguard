import { describe, expect, it } from 'vitest'
import { HttpRequestError } from '../api/httpClient'
import {
  FORA_DA_AREA,
  FOTO_RECUSADA,
  mensagemParaUsuario,
  SEM_CONEXAO,
  SEM_LOCALIZACAO,
} from './mensagemErro'

const erro422 = (campos: Record<string, string[]>) =>
  new HttpRequestError('/api/v1/visitas', 422, 'POST', 'Dados inválidos: lat, lon.', campos)

const FORA =
  'fora dos setores carregados: lat -23.55, lon -46.63; esperado ponto dentro de um setor'

describe('mensagemParaUsuario', () => {
  it('troca "Dados inválidos: lat, lon." por um aviso de fora da área', () => {
    expect(mensagemParaUsuario(erro422({ lat: [FORA], lon: [FORA] }))).toBe(FORA_DA_AREA)
  })

  it('pede o GPS quando a localização não chegou', () => {
    const semPosicao = erro422({ lat: ['obrigatório'], lon: ['obrigatório'] })
    expect(mensagemParaUsuario(semPosicao)).toBe(SEM_LOCALIZACAO)
  })

  it('junta os avisos na ordem de importância, sem repetir', () => {
    const varios = erro422({
      'focos.0.foto': ['inválido: arquivo não é jpeg, png ou webp'],
      lon: [FORA],
      lat: [FORA],
    })
    expect(mensagemParaUsuario(varios)).toBe(`${FORA_DA_AREA} ${FOTO_RECUSADA}`)
  })

  it('explica a regra do foco em vez de "Dados inválidos: tem_foco."', () => {
    const fechadoComFoco = erro422({
      tem_foco: ['inválido: true; esperado false quando situacao é fechado'],
    })
    expect(mensagemParaUsuario(fechadoComFoco)).toMatch(
      /^Foco só pode ser registrado em imóvel trabalhado/,
    )
  })

  it('pede para conferir o formulário quando o campo não tem aviso próprio', () => {
    expect(mensagemParaUsuario(erro422({ situacao: ['inválido: aberto'] }))).toBe(
      'Confira as respostas do formulário e tente de novo.',
    )
  })

  it('explica o limite de envios e a foto grande pelo status', () => {
    expect(mensagemParaUsuario(new HttpRequestError('/api/v1/denuncias', 429, 'POST'))).toBe(
      'Muitos envios em pouco tempo. Espere um pouco e tente de novo mais tarde.',
    )
    expect(mensagemParaUsuario(new HttpRequestError('/api/v1/denuncias', 413, 'POST'))).toMatch(
      /foto ficou grande demais/,
    )
  })

  it('fala de internet quando nem houve resposta, e de sistema num 500', () => {
    expect(mensagemParaUsuario(new TypeError('Failed to fetch'))).toBe(SEM_CONEXAO)
    expect(mensagemParaUsuario(new HttpRequestError('/api/v1/visitas', 500, 'POST'))).toBe(
      'O sistema está com problema agora. Tente de novo em alguns minutos.',
    )
  })
})
