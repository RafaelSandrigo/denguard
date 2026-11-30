import { describe, expect, it } from 'vitest'
import type { SetorProps } from '../api/types'
import {
  comFoco,
  comPosicaoAtualizada,
  comSituacao,
  montarFormVisita,
  validarVisita,
  VISITA_VAZIA,
  type Visita,
} from './visita'

describe('comPosicaoAtualizada', () => {
  const setor = { cd_setor: '350650805000108', ranking: 40, prioridade: 0.3 } as SetorProps
  const resposta = { id: 1, cd_setor: '350650805000108', setor: { ranking: 6, prioridade: 0.61 } }

  it('troca ranking e prioridade pelos que a API devolveu', () => {
    expect(comPosicaoAtualizada(setor, resposta)).toMatchObject({ ranking: 6, prioridade: 0.61 })
  })

  it('mantém o setor quando a resposta é de outro setor ou ainda não veio', () => {
    expect(comPosicaoAtualizada(setor, { ...resposta, cd_setor: '350650805000002' })).toBe(setor)
    expect(comPosicaoAtualizada(setor, null)).toBe(setor)
  })
})

const COMPLETA: Visita = {
  agente: ' ACE-03 ',
  tipo_imovel: 'ponto_estrategico',
  situacao: 'trabalhado',
  tem_foco: true,
  ponto_estrategico_id: 12,
  foco: { tipo_deposito: 'D1', quantidade: 3, foto: new Blob(['x'], { type: 'image/jpeg' }) },
}

describe('validarVisita', () => {
  it('lista tudo o que falta numa visita vazia', () => {
    expect(validarVisita(VISITA_VAZIA)).toEqual([
      'Informe seu código de agente.',
      'Escolha o tipo de imóvel.',
      'Escolha a situação da visita.',
    ])
  })

  it('pergunta do foco só quando o imóvel foi trabalhado', () => {
    const trabalhado: Visita = { ...COMPLETA, tem_foco: null }
    expect(validarVisita(trabalhado)).toEqual(['Diga se encontrou foco.'])
    expect(validarVisita({ ...trabalhado, situacao: 'fechado' })).toEqual([])
  })

  it('exige o ponto estratégico e o tipo de depósito quando se aplicam', () => {
    const incompleta = {
      ...COMPLETA,
      ponto_estrategico_id: null,
      foco: { ...COMPLETA.foco, tipo_deposito: null },
    }
    expect(validarVisita(incompleta)).toEqual([
      'Escolha qual ponto estratégico foi vistoriado.',
      'Escolha o tipo de depósito do foco.',
    ])
  })

  it('aceita uma visita completa', () => {
    expect(validarVisita(COMPLETA)).toEqual([])
  })
})

describe('montarFormVisita', () => {
  it('usa os nomes de campo do contrato e não manda data nem setor', () => {
    const form = montarFormVisita(COMPLETA, { lat: -21.29, lon: -50.34 })
    expect([...form.keys()]).toEqual([
      'lat',
      'lon',
      'agente',
      'tipo_imovel',
      'situacao',
      'tem_foco',
      'ponto_estrategico_id',
      'focos[0][tipo_deposito]',
      'focos[0][quantidade]',
      'focos[0][foto]',
    ])
    expect(form.get('agente')).toBe('ACE-03')
    expect(form.get('tem_foco')).toBe('1')
  })

  it('omite ponto estratégico e foco quando não se aplicam', () => {
    const simples: Visita = { ...COMPLETA, tipo_imovel: 'residencia', tem_foco: false }
    const form = montarFormVisita(simples, { lat: -21.29, lon: -50.34 })
    expect(form.has('ponto_estrategico_id')).toBe(false)
    expect(form.has('focos[0][tipo_deposito]')).toBe(false)
    expect(form.get('tem_foco')).toBe('0')
  })

  // Regressão: fechado + "Sim" chegava à API e voltava 422 em tem_foco.
  it('nunca manda foco em imóvel fechado ou recusado', () => {
    const fechadoComFoco: Visita = { ...COMPLETA, situacao: 'fechado', tem_foco: true }
    const form = montarFormVisita(fechadoComFoco, { lat: -21.29, lon: -50.34 })
    expect(form.get('tem_foco')).toBe('0')
    expect(form.has('focos[0][tipo_deposito]')).toBe(false)
  })
})

describe('comSituacao', () => {
  it('fechado ou recusado responde "Não" ao foco sozinho', () => {
    expect(comSituacao(COMPLETA, 'fechado')).toMatchObject({ situacao: 'fechado', tem_foco: false })
    expect(comSituacao(COMPLETA, 'recusado').tem_foco).toBe(false)
  })

  it('voltar para trabalhado pede a resposta de novo', () => {
    const fechado = comSituacao(COMPLETA, 'fechado')
    expect(comSituacao(fechado, 'trabalhado').tem_foco).toBeNull()
  })

  it('mantém a resposta quando continua trabalhado', () => {
    expect(comSituacao(COMPLETA, 'trabalhado')).toBe(COMPLETA)
  })
})

describe('comFoco', () => {
  it('só registra foco em imóvel trabalhado com "Sim"', () => {
    expect(comFoco(COMPLETA)).toBe(true)
    expect(comFoco({ ...COMPLETA, situacao: 'recusado' })).toBe(false)
    expect(comFoco({ ...COMPLETA, tem_foco: false })).toBe(false)
  })
})
