import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SetoresCollection } from '../api/types'
import { FakeLocalizadorControlado } from '../test/FakeLocalizadorControlado'
import { montarHook } from '../test/montarHook'
import { SETORES_DO_CENTRO } from '../test/setoresDoCentro'
import { useLocalDoUsuario } from './useLocalDoUsuario'

const NO_CENTRO = { lat: -21.29, lon: -50.34, precisao_m: 10 }
const OUTRO_NO_CENTRO = { lat: -21.295, lon: -50.335, precisao_m: 8 }
const EM_SAO_PAULO = { lat: -23.55, lon: -46.63, precisao_m: 5 }
// Dentro do retângulo aproximado da cidade, mas fora do único setor de SETORES_DO_CENTRO.
const SO_NO_RETANGULO = { lat: -21.25, lon: -50.4, precisao_m: 30 }
const MARCADO = { lat: -21.285, lon: -50.345 }

afterEach(() => vi.unstubAllGlobals())

async function montar(setores: SetoresCollection | null = SETORES_DO_CENTRO) {
  const gps = new FakeLocalizadorControlado()
  const useLocalComGps = (lista: SetoresCollection | null) => useLocalDoUsuario(gps, lista)
  const onde = await montarHook(useLocalComGps, setores)
  const responder = (pedido: number, posicao: typeof NO_CENTRO) =>
    act(async () => gps.pedidos[pedido].resolver(posicao))
  return { gps, onde, responder }
}

// GPS já em Birigui e a pessoa tentando de novo pela tela de correção (pedido 1).
async function tentandoDeNovo() {
  const cenario = await montar()
  await cenario.responder(0, NO_CENTRO)
  await act(async () => cenario.onde.atual.corrigir())
  await act(async () => cenario.onde.atual.tentarGps())
  return cenario
}

describe('nova tentativa do GPS abandonada', () => {
  it('voltar antes da leitura chegar mantém a posição e não reabre o mapa', async () => {
    const { onde, responder } = await tentandoDeNovo()

    await act(async () => onde.atual.voltar())
    expect(onde.atual.buscando).toBe(false)
    await responder(1, EM_SAO_PAULO)

    expect(onde.atual.local).toEqual(NO_CENTRO)
    expect(onde.atual.motivo).toBeNull()
  })

  it('o erro de uma tentativa abandonada não aparece na tela', async () => {
    const { gps, onde } = await tentandoDeNovo()

    await act(async () => onde.atual.voltar())
    await act(async () => gps.pedidos[1].rejeitar(new Error('demorou')))

    expect(onde.atual.erro).toBeNull()
  })

  it('uma leitura antiga não sobrescreve um ponto confirmado', async () => {
    const { onde, responder } = await tentandoDeNovo()

    await act(async () => onde.atual.confirmar(MARCADO))
    expect(onde.atual.buscando).toBe(false)
    await responder(1, OUTRO_NO_CENTRO)

    expect(onde.atual.local).toEqual({ ...MARCADO, precisao_m: null })
    expect(onde.atual.motivo).toBeNull()
  })

  it('a leitura de uma tentativa antiga não sobrescreve a da atual', async () => {
    const { onde, responder } = await tentandoDeNovo()

    await act(async () => onde.atual.tentarGps())
    await responder(2, OUTRO_NO_CENTRO)
    await responder(1, EM_SAO_PAULO)

    expect(onde.atual.local).toEqual(OUTRO_NO_CENTRO)
    expect(onde.atual.motivo).toBeNull()
  })

  it('aceita a leitura da tentativa atual e fecha o mapa', async () => {
    const { onde, responder } = await tentandoDeNovo()

    await responder(1, OUTRO_NO_CENTRO)

    expect(onde.atual.local).toEqual(OUTRO_NO_CENTRO)
    expect(onde.atual.motivo).toBeNull()
    expect(onde.atual.buscando).toBe(false)
  })
})

describe('setores que chegam durante a busca do GPS', () => {
  it('confere a leitura com a lista nova e mantém o ponto marcado', async () => {
    const { onde, responder } = await montar(null)
    await act(async () => onde.atual.confirmar(MARCADO))
    await act(async () => onde.atual.tentarGps())

    await onde.atualizar(SETORES_DO_CENTRO)
    await responder(1, SO_NO_RETANGULO)

    expect(onde.atual.local).toEqual({ ...MARCADO, precisao_m: null })
    expect(onde.atual.motivo).toBe('correcao')
  })
})
