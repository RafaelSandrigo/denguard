import { describe, expect, it } from 'vitest'
import { PLANO_EXEMPLO, pontosExemplo } from '../test/planoSemana'
import { cruzarPontosVencidos, pontosDaEquipe, setoresDaEquipe } from './pontosDoPlano'

describe('cruzarPontosVencidos', () => {
  it('traz setor e endereço do GET /pontos-estrategicos pelo id', () => {
    const pontos = pontosExemplo([{ id: 1, cd_setor: '350650805000002', endereco: 'Rua A, 1' }])

    expect(cruzarPontosVencidos(PLANO_EXEMPLO, pontos)).toEqual({
      localizados: [
        {
          id: 1,
          nome: 'Borracharia X',
          endereco: 'Rua A, 1',
          cdSetor: '350650805000002',
          diasSemVistoria: null,
        },
      ],
      aConfirmar: 1,
    })
  })

  it('sem os pontos (a API falhou), todos os vencidos ficam a confirmar', () => {
    expect(cruzarPontosVencidos(PLANO_EXEMPLO, null)).toEqual({ localizados: [], aConfirmar: 2 })
  })

  it('ponto sem setor não é localizado', () => {
    const pontos = pontosExemplo([{ id: 1, cd_setor: null, endereco: 'Rua A, 1' }])

    expect(cruzarPontosVencidos(PLANO_EXEMPLO, pontos).aConfirmar).toBe(2)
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
    const { localizados } = cruzarPontosVencidos(
      PLANO_EXEMPLO,
      pontosExemplo([
        { id: 1, cd_setor: '350650805000002', endereco: null },
        { id: 2, cd_setor: '350650805000001', endereco: null },
      ]),
    )

    expect(pontosDaEquipe(PLANO_EXEMPLO, 2, localizados).map(({ id }) => id)).toEqual([2])
  })
})
