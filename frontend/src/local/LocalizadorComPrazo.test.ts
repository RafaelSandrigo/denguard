import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalizadorNavegador } from '../agente/localizador'
import { FakeGeolocation } from '../test/FakeGeolocation'
import { FakeLocalizador } from '../test/FakeLocalizador'
import { FakeLocalizadorControlado } from '../test/FakeLocalizadorControlado'
import { FakePermissao } from '../test/FakePermissao'
import { GPS_DEMOROU, LocalizadorComPrazo } from './LocalizadorComPrazo'

describe('LocalizadorComPrazo', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('aceita a leitura que chega aos 12 segundos', async () => {
    const gps = new FakeLocalizadorControlado()
    const posicao = { lat: -21.29, lon: -50.34, precisao_m: 10 }
    const leitura = new LocalizadorComPrazo(gps).obterPosicao()
    leitura.catch(() => {})

    await vi.advanceTimersByTimeAsync(12_000)
    gps.pedidos[0].resolver(posicao)

    await expect(leitura).resolves.toEqual(posicao)
  })

  it('desiste só depois de 20 segundos sem resposta', async () => {
    const falhou = vi.fn()
    new LocalizadorComPrazo(new FakeLocalizador(null)).obterPosicao().catch(falhou)

    await vi.advanceTimersByTimeAsync(19_999)
    expect(falhou).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(falhou).toHaveBeenCalledWith(new Error(GPS_DEMOROU))
  })

  it('só começa a contar depois da resposta ao pedido de permissão', async () => {
    const permissao = new FakePermissao()
    const falhou = vi.fn()
    const localizador = new LocalizadorComPrazo(new FakeLocalizador(null), permissao)
    localizador.obterPosicao().catch(falhou)

    await vi.advanceTimersByTimeAsync(60_000)
    expect(falhou).not.toHaveBeenCalled()
    permissao.responder()
    await vi.advanceTimersByTimeAsync(19_999)
    expect(falhou).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(falhou).toHaveBeenCalledWith(new Error(GPS_DEMOROU))
  })

  it('não arma o prazo se o GPS respondeu antes da permissão ser avisada', async () => {
    const permissao = new FakePermissao()
    const posicao = { lat: -21.29, lon: -50.34, precisao_m: 10 }
    const localizador = new LocalizadorComPrazo(new FakeLocalizador(posicao), permissao)

    await localizador.obterPosicao()
    permissao.responder()
    await vi.advanceTimersByTimeAsync(0)

    expect(vi.getTimerCount()).toBe(0)
  })

  it('devolve a posição e desarma o prazo quando o GPS responde', async () => {
    const posicao = { lat: -21.29, lon: -50.34, precisao_m: 10 }
    const localizador = new LocalizadorComPrazo(new FakeLocalizador(posicao))

    await expect(localizador.obterPosicao()).resolves.toEqual(posicao)
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([
    [1, 'bloqueada'],
    [2, 'não informou'],
  ])('repassa na hora o erro %i do GPS', async (codigo, trecho) => {
    vi.stubGlobal('navigator', { geolocation: new FakeGeolocation(codigo) })
    const localizador = new LocalizadorComPrazo(new LocalizadorNavegador())

    await expect(localizador.obterPosicao()).rejects.toThrow(trecho)
    expect(vi.getTimerCount()).toBe(0)
  })
})
