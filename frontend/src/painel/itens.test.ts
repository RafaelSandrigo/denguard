import { describe, expect, it } from 'vitest'
import type { DenunciaProps, PlanoSemana } from '../api/types'
import { umSetor } from '../test/setores'
import { calcularFaixas } from './cores'
import { indexarSetores, itensDenuncias, itensPlano, itensRanking, linhasDeBaixo } from './itens'

const MANUELA_1 = umSetor({
  cd_setor: '1',
  rotulo: 'Residencial Manuela · Rua Santo Mamprim 3',
  bairro: 'Residencial Manuela',
  ranking: 2,
  ponto_cego: true,
  pe_vencidos: 2,
})
const MANUELA_2 = umSetor({
  cd_setor: '2',
  rotulo: 'Residencial Manuela',
  bairro: 'Residencial Manuela',
  ranking: 3,
})
const CENTRO = umSetor({ cd_setor: '3', ranking: 1, foco_estimado: true })
const SETORES = [MANUELA_1, MANUELA_2, CENTRO]
const FAIXAS = calcularFaixas([0.1, 0.2, 0.3, 0.4, 0.5])

describe('itensRanking', () => {
  it('ordena pelo ranking e resume os motivos em etiquetas', () => {
    const itens = itensRanking(SETORES, FAIXAS)
    expect(itens.map(({ cdSetor }) => cdSetor)).toEqual(['3', '1', '2'])
    expect(itens[1]).toMatchObject({
      marca: { tipo: 'posicao', texto: '2º' },
      etiquetas: ['ponto cego', '2 PEs vencidos'],
      valor: '0,50',
      detalhe: 'risco 0,50 · 0% vistoriado · 100 domicílios',
    })
  })
})

describe('linhasDeBaixo', () => {
  it('põe a rua ou o código na frente quando o bairro se repete', () => {
    expect(linhasDeBaixo(itensRanking(SETORES, FAIXAS))).toEqual([
      'foco estimado · Rua A',
      'Rua Santo Mamprim 3 · ponto cego · 2 PEs vencidos',
      'Setor 2',
    ])
  })

  it('não gasta a linha com o código do setor quando o nome já é único', () => {
    const [item] = itensRanking([{ ...MANUELA_2, foco_estimado: true }], FAIXAS)
    expect(linhasDeBaixo([item])).toEqual(['foco estimado'])
  })
})

describe('itensDenuncias', () => {
  const denuncia = (campos: Partial<DenunciaProps>): DenunciaProps => ({
    id: 1,
    cd_setor: '3',
    descricao: 'Pneus',
    status: 'pendente',
    criado_em: '2026-11-17T15:00:00Z',
    tem_foto: false,
    ...campos,
  })

  it('põe as mais recentes primeiro, com bairro, data, foto e ranking', () => {
    const recente = denuncia({ id: 2, criado_em: '2026-11-20T15:00:00Z', tem_foto: true })
    const itens = itensDenuncias([denuncia({}), recente], indexarSetores(SETORES))
    expect(itens[0]).toMatchObject({
      chave: '2',
      etiquetas: ['Centro', '20/11', 'com foto'],
      valor: '1º',
    })
    expect(linhasDeBaixo(itens)).toEqual([
      'nº 2 · Centro · 20/11 · com foto',
      'nº 1 · Centro · 17/11',
    ])
    expect(linhasDeBaixo(itens.slice(1))).toEqual(['Centro · 17/11'])
  })

  it('denúncia sem setor continua na lista, sem levar ao mapa', () => {
    const [item] = itensDenuncias([denuncia({ cd_setor: null })], indexarSetores(SETORES))
    expect(item).toMatchObject({ cdSetor: null, valor: '–' })
    expect(item.etiquetas[0]).toBe('fora dos setores')
  })
})

describe('itensPlano', () => {
  it('numera as paradas por equipe e guarda os motivos no detalhe', () => {
    const parada = (cd_setor: string, motivos: string[]) => ({
      cd_setor,
      rotulo: 'Residencial Manuela · Rua X',
      prioridade: 0.7,
      motivos,
    })
    const plano = {
      equipes: [
        { equipe: 1, setores: [parada('1', ['ponto cego']), parada('2', [])] },
        { equipe: 2, setores: [parada('3', [])] },
      ],
    } as Partial<PlanoSemana> as PlanoSemana
    const itens = itensPlano(plano, indexarSetores(SETORES))
    expect(itens.map(({ etiquetas }) => etiquetas.join(' · '))).toEqual([
      'Equipe 1 · parada 1 · ponto cego',
      'Equipe 1 · parada 2',
      'Equipe 2 · parada 1',
    ])
    expect(itens.map(({ detalhe }) => detalhe)).toEqual(['ponto cego', 'rotina', 'rotina'])
  })
})
