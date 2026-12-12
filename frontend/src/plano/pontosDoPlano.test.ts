import { describe, expect, it } from 'vitest'
import { PLANO_EXEMPLO, pontosExemplo } from '../test/planoSemana'
import { cruzarPontosVencidos, pontosDaEquipe, setoresDaEquipe } from './pontosDoPlano'

describe('cruzarPontosVencidos', () => {
  it('usa o setor do próprio plano e completa o endereço pelo id', () => {
    const pontos = pontosExemplo([{ id: 1, cd_setor: '350650805000002', endereco: 'Rua A, 1' }])

    expect(cruzarPontosVencidos(PLANO_EXEMPLO, pontos)).toEqual([
      {
        id: 1,
        nome: 'Borracharia X',
        endereco: 'Rua A, 1',
        cdSetor: '350650805000002',
        diasSemVistoria: null,
      },
      {
        id: 2,
        nome: 'Lava-rápido Y',
        endereco: null,
        cdSetor: '350650805000001',
        diasSemVistoria: 22,
      },
    ])
  })

  it('sem os pontos (a API falhou ou não respondeu), mantém o setor e deixa o endereço null', () => {
    expect(
      cruzarPontosVencidos(PLANO_EXEMPLO, null).map(({ cdSetor, endereco }) => [cdSetor, endereco]),
    ).toEqual([
      ['350650805000002', null],
      ['350650805000001', null],
    ])
  })
})

describe('setoresDaEquipe', () => {
  it('ordena pela prioridade, da maior para a menor', () => {
    const invertido = {
      ...PLANO_EXEMPLO,
      equipes: [{ equipe: 1, setores: [...PLANO_EXEMPLO.equipes[0].setores].reverse() }],
    }

    expect(setoresDaEquipe(invertido, 1).map(({ rotulo }) => rotulo)).toEqual([
      'Jd Alvorada',
      'Vila Xavier',
    ])
  })

  it('equipe fora do plano é erro com as equipes existentes', () => {
    expect(() => setoresDaEquipe(PLANO_EXEMPLO, 9)).toThrow(
      'equipe 9 não está no plano; esperado uma de: 1, 2',
    )
  })
})

describe('pontosDaEquipe', () => {
  it('fica só com os pontos dos setores da equipe', () => {
    const pontos = cruzarPontosVencidos(PLANO_EXEMPLO, null)

    expect(pontosDaEquipe(PLANO_EXEMPLO, 2, pontos).map(({ id }) => id)).toEqual([2])
  })
})
