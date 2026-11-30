import { describe, expect, it } from 'vitest'
import type { SetorProps } from '../api/types'
import {
  comPosicaoAtualizada,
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
      'Diga se encontrou foco.',
    ])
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
})
