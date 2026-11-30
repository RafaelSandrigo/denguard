import { describe, expect, it } from 'vitest'
import type { SetorProps } from '../api/types'
import { acoesSugeridas, motivos } from './diagnostico'

const SEM_VISITA: SetorProps = {
  cd_setor: '350650805000002',
  rotulo: 'Jd Alvorada',
  bairro: 'Jd Alvorada',
  domicilios: 300,
  risco_estrutural: 0.9,
  imoveis_trabalhados_30d: 0,
  imoveis_com_foco_30d: 0,
  cobertura_30d: 0,
  indice_foco_30d: null,
  foco_estimado: true,
  pe_total: 0,
  pe_vencidos: 0,
  denuncias_pendentes: 0,
  c_risco: 0.9,
  c_sem_cobertura: 1,
  c_foco: 0.9,
  c_pe: 0,
  prioridade: 0.84,
  ponto_cego: true,
  ranking: 1,
}

const VISITADO_COM_FOCO: SetorProps = {
  ...SEM_VISITA,
  imoveis_trabalhados_30d: 60,
  imoveis_com_foco_30d: 6,
  cobertura_30d: 0.2,
  indice_foco_30d: 0.1,
  foco_estimado: false,
  c_risco: 0.3,
  c_sem_cobertura: 0.6,
  c_foco: 1,
  ponto_cego: false,
  pe_vencidos: 1,
  denuncias_pendentes: 2,
}

describe('motivos', () => {
  it('repete as frases do exemplo do contrato para um setor sem visita', () => {
    expect(motivos(SEM_VISITA)).toEqual([
      'risco estrutural alto (0,90)',
      'sem vistoria nos últimos 30 dias',
      'foco estimado alto (sem visita, usa o risco estrutural)',
      'ponto cego',
    ])
  })

  it('usa o índice real de foco e conta os pontos estratégicos vencidos', () => {
    expect(motivos(VISITADO_COM_FOCO)).toEqual([
      'índice de foco alto (10% dos imóveis)',
      '1 ponto estratégico vencido',
    ])
  })
})

describe('acoesSugeridas', () => {
  it('manda a primeira vistoria quando ninguém foi ao setor', () => {
    expect(acoesSugeridas(SEM_VISITA)).toEqual([
      'Mandar equipe para a primeira vistoria: ninguém visitou o setor nos últimos 30 dias.',
    ])
  })

  it('pede bloqueio, pontos estratégicos e denúncias quando há foco confirmado', () => {
    expect(acoesSugeridas(VISITADO_COM_FOCO)).toEqual([
      'Fazer bloqueio: eliminar criadouros e revisitar os imóveis com foco.',
      'Vistoriar 1 ponto estratégico vencido (prazo de 15 dias).',
      'Atender 2 denúncias pendentes de moradores.',
    ])
  })

  it('mantém a rotina quando nada se destaca', () => {
    const tranquilo = { ...VISITADO_COM_FOCO, c_foco: 0.1, pe_vencidos: 0, denuncias_pendentes: 0 }
    expect(acoesSugeridas(tranquilo)).toEqual(['Manter a rotina de visitas do setor.'])
  })
})
