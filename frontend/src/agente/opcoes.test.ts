import { describe, expect, it } from 'vitest'
import { resumirVisita } from './opcoes'
import { type Visita, VISITA_VAZIA } from './visita'

const TRABALHADA: Visita = {
  ...VISITA_VAZIA,
  tipo_imovel: 'residencia',
  situacao: 'trabalhado',
  tem_foco: false,
}

describe('resumirVisita', () => {
  it('diz que não havia foco em imóvel trabalhado', () => {
    expect(resumirVisita(TRABALHADA)).toBe('Residência · Trabalhado · sem foco')
  })

  it('não fala de foco em imóvel fechado', () => {
    expect(resumirVisita({ ...TRABALHADA, situacao: 'fechado' })).toBe('Residência · Fechado')
  })

  it('descreve o depósito e a quantidade', () => {
    const comFoco: Visita = {
      ...TRABALHADA,
      tem_foco: true,
      foco: { tipo_deposito: 'D1', quantidade: 3, foto: null },
    }
    expect(resumirVisita(comFoco)).toBe('Residência · Trabalhado · foco em 3 depósitos D1 (Pneu)')
  })
})
