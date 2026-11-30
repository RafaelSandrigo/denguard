import { describe, expect, it } from 'vitest'
import type { PlanoSemana } from '../api/types'
import { classeUrgencia, resumoPlano } from './plano'

const PLANO: PlanoSemana = {
  data_referencia: '2026-11-29T18:00:00Z',
  semana: 202646,
  agentes_por_equipe: 5,
  alerta: { nivel: 3, tendencia: 'subindo' },
  urgencia: 'alta',
  equipes: [],
  pontos_estrategicos_vencidos: [],
  denuncias_pendentes: 1,
}

describe('resumoPlano', () => {
  it('junta urgência, semana e denúncias pendentes', () => {
    expect(resumoPlano(PLANO)).toBe(
      'Urgência alta · alerta nível 3, subindo · SE 46/2026 · 1 denúncia pendente',
    )
  })

  it('não quebra quando a API manda o plano sem alerta', () => {
    const semAlerta = {
      ...PLANO,
      semana: null,
      alerta: null,
      urgencia: null,
      denuncias_pendentes: 0,
    }
    expect(resumoPlano(semAlerta)).toBe('Sem alerta carregado')
    expect(classeUrgencia(semAlerta)).toBe('urgencia urgencia--sem-alerta')
  })
})

describe('classeUrgencia', () => {
  it('usa a urgência do alerta', () => {
    expect(classeUrgencia(PLANO)).toBe('urgencia urgencia--alta')
  })
})
