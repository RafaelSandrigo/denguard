import { describe, expect, it } from 'vitest'
import { PLANO_EXEMPLO } from '../test/planoSemana'
import {
  formatarData,
  formatarPrioridade,
  textoAConfirmar,
  textoAlerta,
  textoDiasSemVistoria,
  textoUrgencia,
} from './formatos'

describe('formatos do plano', () => {
  it('formata a data no horário de Brasília', () => {
    expect(formatarData('2026-11-30T01:00:00Z')).toBe('29/11/2026')
  })

  it('formata a prioridade com vírgula e duas casas', () => {
    expect(formatarPrioridade(0.8)).toBe('0,80')
  })

  it('descreve o alerta com a cor e a tendência em minúsculas', () => {
    const estavel = {
      ...PLANO_EXEMPLO,
      alerta: { nivel: 2 as const, tendencia: 'estavel' as const },
    }

    expect(textoAlerta(estavel)).toBe('nível 2 (amarelo), tendência estável')
  })

  it('escreve crítica com acento e avisa quando não há alerta', () => {
    expect(textoUrgencia({ ...PLANO_EXEMPLO, urgencia: 'critica' })).toBe('crítica')
    expect(textoUrgencia({ ...PLANO_EXEMPLO, urgencia: null })).toBe('sem alerta')
  })

  it('conta os dias sem vistoria no singular e no plural', () => {
    expect(textoDiasSemVistoria(1)).toBe('1 dia sem vistoria')
    expect(textoDiasSemVistoria(22)).toBe('22 dias sem vistoria')
    expect(textoDiasSemVistoria(null)).toBe('nunca vistoriado')
  })

  it('conta os pontos a confirmar sem nome nem endereço', () => {
    expect(textoAConfirmar(3)).toBe(
      '3 pontos estratégicos a confirmar em campo nos setores desta semana',
    )
  })
})
