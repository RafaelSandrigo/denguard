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

// Quadrado pequeno em torno de uma longitude: os setores 1 e 4 ficam vizinhos, assim como 2 e 3.
const LONGITUDE_POR_RANKING: Record<number, number> = {
  1: -50.3,
  2: -50.4,
  3: -50.39,
  4: -50.31,
  5: -50.5,
}

const quadrado = (lon: number) => ({
  type: 'Polygon' as const,
  coordinates: [
    [
      [lon, -21.3],
      [lon + 0.002, -21.3],
      [lon + 0.002, -21.298],
      [lon, -21.298],
      [lon, -21.3],
    ],
  ],
})

const PENDENCIAS: Record<number, number> = { 1: 2, 5: 9 }

const SETORES: SetoresCollection = {
  type: 'FeatureCollection',
  data_referencia: '2026-11-29T18:00:00Z',
  features: [5, 2, 4, 1, 3].map((ranking) => ({
    type: 'Feature',
    geometry: quadrado(LONGITUDE_POR_RANKING[ranking]),
    properties: setor(ranking, { denuncias_pendentes: PENDENCIAS[ranking] ?? 0 }),
  })),
}

const ALERTA = { nivel: 3, tendencia: 'subindo', se: 202646 } as Alerta

const ponto = (id: number, ranking: number, dias: number | null) => ({
  type: 'Feature' as const,
  geometry: { type: 'Point' as const, coordinates: [-50.34, -21.29] },
  properties: {
    id,
    nome: `Borracharia (exemplo ${id})`,
    categoria: 'borracharia' as const,
    cnae: '4520006',
    endereco: null,
    precisao_geo: 'endereco' as const,
    origem: 'cnpj',
    cd_setor: `35065080500000${ranking}`,
    ultima_visita: null,
    dias_sem_vistoria: dias,
    vencido: true,
  },
})

const PONTOS: PontosEstrategicosCollection = {
  type: 'FeatureCollection',
  features: [ponto(3, 4, 20), ponto(2, 5, null), ponto(1, 1, null)],
}

describe('montarPlanoSemana', () => {
  const plano = montarPlanoSemana({ setores: SETORES, alerta: ALERTA, pontos: PONTOS }, 2, 2)

  it('divide os primeiros do ranking por proximidade, a partir do melhor setor livre', () => {
    expect(plano.equipes.map(({ setores }) => setores.map(({ rotulo }) => rotulo))).toEqual([
      ['Setor 1', 'Setor 4'],
      ['Setor 2', 'Setor 3'],
    ])
  })

  it('traz urgência, semana e as pendências só dos setores escolhidos', () => {
    expect(plano.urgencia).toBe('alta')
    expect(plano.semana).toBe(202646)
    expect(plano.denuncias_pendentes).toBe(2)
    expect(plano.pontos_estrategicos_vencidos.map(({ id, cd_setor }) => [id, cd_setor])).toEqual([
      [1, '350650805000001'],
      [3, '350650805000004'],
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
