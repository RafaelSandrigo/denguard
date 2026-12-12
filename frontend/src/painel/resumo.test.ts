import { describe, expect, it } from 'vitest'
import type { DenunciaProps, PlanoSemana } from '../api/types'
import { umSetor } from '../test/setores'
import { calcularFaixas } from './cores'
import { indexarSetores } from './itens'
import {
  coberturaDaCidade,
  type Fato,
  resumoCegos,
  resumoDenuncias,
  resumoDoPlano,
  resumoGeral,
} from './resumo'

const A = umSetor({
  cd_setor: 'a',
  ranking: 1,
  prioridade: 0.9,
  domicilios: 300,
  imoveis_trabalhados_30d: 30,
  ponto_cego: true,
  pe_vencidos: 2,
  c_risco: 1,
})
const B = umSetor({
  cd_setor: 'b',
  rotulo: 'Centro · Rua B',
  ranking: 60,
  prioridade: 0.1,
  domicilios: 100,
  imoveis_trabalhados_30d: 50,
  pe_vencidos: 1,
})
const C = umSetor({ cd_setor: 'c', ranking: 2, prioridade: 0.4, bairro: 'Quemil', domicilios: 0 })
const SETORES = [A, B, C]
const POR_CODIGO = indexarSetores(SETORES)
const valores = (fatos: Fato[]) => fatos.map(({ valor }) => valor)

describe('coberturaDaCidade', () => {
  it('pondera pelos domicílios', () => {
    expect(coberturaDaCidade([A, B])).toBe(0.2)
  })

  it('não divide por zero', () => {
    expect(coberturaDaCidade([C])).toBe(0)
  })
})

describe('resumoGeral', () => {
  it('conta cegos, cobertura e PEs, e o componente que mais pesa só no topo', () => {
    const resumo = resumoGeral(SETORES)
    expect(valores(resumo.fatos)).toEqual(['1', '20%', '3'])
    expect(resumo.tituloBarras).toBe('O que mais pesa nos 2 primeiros')
    expect(resumo.barras.map(({ quantidade }) => quantidade)).toEqual([1, 1, 0, 0])
  })
})

describe('resumoCegos', () => {
  it('olha só os pontos cegos e omite faixas vazias', () => {
    const resumo = resumoCegos(SETORES, calcularFaixas([0.1, 0.3, 0.5, 0.7, 0.9]))
    expect(valores(resumo.fatos)).toEqual(['1', '300', '2'])
    expect(resumo.barras).toEqual([
      { chave: '#bd0026', rotulo: 'Muito alta', quantidade: 1, cor: '#bd0026' },
    ])
  })
})

describe('resumoDenuncias', () => {
  const REFERENCIA = '2026-11-29T18:00:00Z'
  const denuncia = (
    id: number,
    cd_setor: string | null,
    criado_em = REFERENCIA,
  ): DenunciaProps => ({
    id,
    cd_setor,
    descricao: 'Pneus',
    status: 'pendente',
    criado_em,
    tem_foto: id === 1,
  })

  it('conta os últimos 7 dias pela data de referência, com foto e no topo', () => {
    const denuncias = [
      denuncia(1, 'a', '2026-11-28T00:00:00Z'),
      denuncia(2, 'b', '2026-11-10T00:00:00Z'),
      denuncia(3, null, '2026-11-25T00:00:00Z'),
    ]
    const { fatos } = resumoDenuncias(denuncias, POR_CODIGO, REFERENCIA)
    expect(valores(fatos)).toEqual(['2', '1', '1'])
  })

  it('ordena os setores por quantidade, desempata pelo ranking e separa bairros iguais', () => {
    const denuncias = [denuncia(1, 'b'), denuncia(2, 'c'), denuncia(3, 'a'), denuncia(4, 'b')]
    const { barras } = resumoDenuncias(denuncias, POR_CODIGO, REFERENCIA)
    expect(barras.map(({ rotulo, quantidade }) => [rotulo, quantidade])).toEqual([
      ['Centro (Rua B)', 2],
      ['Centro (Rua A)', 1],
      ['Quemil', 1],
    ])
  })
})

describe('resumoDoPlano', () => {
  it('soma os domicílios de cada equipe', () => {
    const parada = (cd_setor: string) => ({ cd_setor, rotulo: '', prioridade: 0, motivos: [] })
    const plano = {
      equipes: [
        { equipe: 1, setores: [parada('a'), parada('b')] },
        { equipe: 2, setores: [parada('c')] },
      ],
    } as Partial<PlanoSemana> as PlanoSemana
    const resumo = resumoDoPlano(plano, POR_CODIGO)
    expect(valores(resumo.fatos)).toEqual(['3', '1', '400'])
    expect(resumo.barras.map(({ quantidade }) => quantidade)).toEqual([400, 0])
  })
})
