import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalizadorNavegador } from '../agente/localizador'
import { FakeGeolocation } from '../test/FakeGeolocation'
import { FakeLocalizador } from '../test/FakeLocalizador'
import { GPS_DEMOROU, LocalizadorComPrazo } from './LocalizadorComPrazo'

describe('LocalizadorComPrazo', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('desiste depois de 8 segundos sem resposta, e não antes', async () => {
    const falhou = vi.fn()
    new LocalizadorComPrazo(new FakeLocalizador(null)).obterPosicao().catch(falhou)

    await vi.advanceTimersByTimeAsync(7999)
    expect(falhou).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(falhou).toHaveBeenCalledWith(new Error(GPS_DEMOROU))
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
