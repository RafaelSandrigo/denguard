import { describe, expect, it } from 'vitest'
import { copiarTexto, type Copiador } from './copiar'

class FakeCopiador implements Copiador {
  readonly copiadosPorSelecao: string[] = []
  readonly clipboard: Pick<Clipboard, 'writeText'> | undefined
  private readonly selecaoFunciona: boolean

  constructor(clipboard: Pick<Clipboard, 'writeText'> | undefined, selecaoFunciona = true) {
    this.clipboard = clipboard
    this.selecaoFunciona = selecaoFunciona
  }

  copiarPorSelecao = (texto: string): boolean => {
    this.copiadosPorSelecao.push(texto)
    return this.selecaoFunciona
  }
}

describe('copiarTexto', () => {
  it('usa a Clipboard API quando ela funciona', async () => {
    const escritos: string[] = []
    const copiador = new FakeCopiador({ writeText: async (texto) => void escritos.push(texto) })

    expect(await copiarTexto('plano', copiador)).toBe(true)
    expect(escritos).toEqual(['plano'])
    expect(copiador.copiadosPorSelecao).toEqual([])
  })

  it('cai na textarea quando a Clipboard API falha', async () => {
    const copiador = new FakeCopiador({
      writeText: () => Promise.reject(new Error('sem permissão')),
    })

    expect(await copiarTexto('plano', copiador)).toBe(true)
    expect(copiador.copiadosPorSelecao).toEqual(['plano'])
  })

  it('cai na textarea quando não há Clipboard API e avisa se ela também falhar', async () => {
    const copiador = new FakeCopiador(undefined, false)

    expect(await copiarTexto('plano', copiador)).toBe(false)
    expect(copiador.copiadosPorSelecao).toEqual(['plano'])
  })
})
