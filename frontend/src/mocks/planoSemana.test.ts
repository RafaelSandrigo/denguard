import { describe, expect, it } from 'vitest'
import type {
  Alerta,
  PontosEstrategicosCollection,
  SetoresCollection,
  SetorProps,
} from '../api/types'
import { montarPlanoSemana } from './planoSemana'

const setor = (ranking: number, extra: Partial<SetorProps> = {}): SetorProps => ({
  cd_setor: `35065080500000${ranking}`,
  rotulo: `Setor ${ranking}`,
  bairro: 'Centro',
  domicilios: 100,
  risco_estrutural: 0.5,
  imoveis_trabalhados_30d: 10,
  imoveis_com_foco_30d: 0,
  cobertura_30d: 0.1,
  indice_foco_30d: 0,
  foco_estimado: false,
  pe_total: 0,
  pe_vencidos: 0,
  denuncias_pendentes: 0,
  c_risco: 0.5,
  c_sem_cobertura: 0.8,
  c_foco: 0,
  c_pe: 0,
  prioridade: 1 - ranking / 10,
  ponto_cego: false,
  ranking,
  motivos: [`motivo do setor ${ranking}`],
  ...extra,
})

const SETORES: SetoresCollection = {
  type: 'FeatureCollection',
  data_referencia: '2026-11-29T18:00:00Z',
  features: [5, 2, 4, 1, 3].map((ranking) => ({
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: [] },
    properties: setor(ranking, { denuncias_pendentes: ranking === 1 ? 2 : 0 }),
  })),
}

const ALERTA = { nivel: 3, tendencia: 'subindo' } as Alerta

const PONTOS: PontosEstrategicosCollection = {
  type: 'FeatureCollection',
  features: [true, false].map((vencido, indice) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-50.34, -21.29] },
    properties: {
      id: indice + 1,
      nome: `Borracharia (exemplo ${indice + 1})`,
      categoria: 'borracharia',
      cnae: '4520006',
      endereco: null,
      precisao_geo: 'endereco',
      origem: 'cnpj',
      cd_setor: null,
      ultima_visita: null,
      dias_sem_vistoria: null,
      vencido,
    },
  })),
}

describe('montarPlanoSemana', () => {
  const plano = montarPlanoSemana({ setores: SETORES, alerta: ALERTA, pontos: PONTOS }, 2, 2)

  it('distribui os setores em round-robin pela ordem do ranking', () => {
    expect(plano.equipes.map(({ setores }) => setores.map(({ rotulo }) => rotulo))).toEqual([
      ['Setor 1', 'Setor 3'],
      ['Setor 2', 'Setor 4'],
    ])
  })

  it('traduz o nível do alerta em urgência e soma as pendências', () => {
    expect(plano.urgencia).toBe('alta')
    expect(plano.denuncias_pendentes).toBe(2)
    expect(plano.pontos_estrategicos_vencidos).toEqual([
      { id: 1, nome: 'Borracharia (exemplo 1)', dias_sem_vistoria: null },
    ])
  })

  it('repassa os motivos da view sem recalcular', () => {
    expect(plano.equipes[0].setores[0].motivos).toEqual(['motivo do setor 1'])
  })

  it('recusa zero equipes', () => {
    expect(() =>
      montarPlanoSemana({ setores: SETORES, alerta: ALERTA, pontos: PONTOS }, 0, 3),
    ).toThrow('equipes=0 e setores_por_equipe=3; esperado 1 ou mais')
  })
})
