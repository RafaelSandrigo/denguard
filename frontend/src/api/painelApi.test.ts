import { describe, expect, it } from 'vitest'
import {
  fetchAlerta,
  fetchDenunciasPendentes,
  fetchPlanoSemana,
  fetchPontosCegos,
  fetchPontosEstrategicos,
  fetchRanking,
  fetchSetores,
} from './painelApi'
import type { Alerta, SetoresCollection, SetorProps } from './types'
import { FakeHttpClient } from '../test/FakeHttpClient'

const SETOR: SetorProps = {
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
  motivos: ['risco estrutural alto (0,90)', 'sem vistoria nos últimos 30 dias', 'ponto cego'],
}

describe('fetchRanking', () => {
  it('pede os 10 primeiros por padrão e tira a lista do envelope', async () => {
    const http = new FakeHttpClient({
      '/api/v1/ranking?limite=10': { data_referencia: '2026-11-29T18:00:00Z', setores: [SETOR] },
    })

    await expect(fetchRanking(http)).resolves.toEqual([SETOR])
    expect(http.requestedPaths).toEqual(['/api/v1/ranking?limite=10'])
  })

  it('repassa o limite pedido', async () => {
    const http = new FakeHttpClient({
      '/api/v1/ranking?limite=3': { data_referencia: '2026-11-29T18:00:00Z', setores: [] },
    })

    await expect(fetchRanking(http, 3)).resolves.toEqual([])
  })
})

describe('fetchPontosCegos', () => {
  it('lê os pontos cegos em /api/v1/pontos-cegos', async () => {
    const http = new FakeHttpClient({
      '/api/v1/pontos-cegos': { data_referencia: '2026-11-29T18:00:00Z', setores: [SETOR] },
    })

    await expect(fetchPontosCegos(http)).resolves.toEqual([SETOR])
  })
})

describe('fetchSetores', () => {
  it('lê os setores em /api/v1/setores', async () => {
    const expected: SetoresCollection = {
      type: 'FeatureCollection',
      data_referencia: '2026-11-29T18:00:00Z',
      features: [],
    }
    const http = new FakeHttpClient({ '/api/v1/setores': expected })

    await expect(fetchSetores(http)).resolves.toEqual(expected)
    expect(http.requestedPaths).toEqual(['/api/v1/setores'])
  })
})

describe('fetchAlerta', () => {
  it('lê o alerta em /api/v1/alerta', async () => {
    const expected: Alerta = {
      geocode: '3506508',
      municipio: 'Birigui',
      se: 202646,
      data_ini_se: '2026-11-15',
      nivel: 1,
      casos_est: 76,
      rt: 1.3872,
      tendencia: 'subindo',
      historico: [{ se: 202646, casos_est: 76, nivel: 1 }],
      previsao: [{ data: '2026-11-29', temp_min: 22.1, temp_max: 30.5, precip_mm: 4.1 }],
    }
    const http = new FakeHttpClient({ '/api/v1/alerta': expected })

    await expect(fetchAlerta(http)).resolves.toEqual(expected)
    expect(http.requestedPaths).toEqual(['/api/v1/alerta'])
  })
})

describe('fetchPlanoSemana', () => {
  it('repassa equipes e setores por equipe na query', async () => {
    const path = '/api/v1/plano-semana?equipes=4&setores_por_equipe=3'
    const http = new FakeHttpClient({ [path]: { equipes: [] } })

    await expect(fetchPlanoSemana(http, 4, 3)).resolves.toEqual({ equipes: [] })
    expect(http.requestedPaths).toEqual([path])
  })
})

describe('fetchDenunciasPendentes', () => {
  it('pede só as denúncias pendentes', async () => {
    const vazio = { type: 'FeatureCollection', features: [] }
    const http = new FakeHttpClient({ '/api/v1/denuncias?status=pendente': vazio })

    await expect(fetchDenunciasPendentes(http)).resolves.toEqual(vazio)
    expect(http.requestedPaths).toEqual(['/api/v1/denuncias?status=pendente'])
  })
})

describe('fetchPontosEstrategicos', () => {
  it('lê os pontos em /api/v1/pontos-estrategicos', async () => {
    const vazio = { type: 'FeatureCollection', features: [] }
    const http = new FakeHttpClient({ '/api/v1/pontos-estrategicos': vazio })

    await expect(fetchPontosEstrategicos(http)).resolves.toEqual(vazio)
  })
})
