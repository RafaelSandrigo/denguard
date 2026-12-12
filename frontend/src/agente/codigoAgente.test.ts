import { afterEach, describe, expect, it, vi } from 'vitest'
import { guardarAgente, lerAgente } from './codigoAgente'

class FakeStorage {
  private readonly valores = new Map<string, string>()
  getItem(chave: string): string | null {
    return this.valores.get(chave) ?? null
  }
  setItem(chave: string, valor: string): void {
    this.valores.set(chave, valor)
  }
}

describe('código do agente', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('guarda sem espaços e lê de volta', () => {
    vi.stubGlobal('localStorage', new FakeStorage())
    expect(lerAgente()).toBe('')
    guardarAgente(' ACE-03 ')
    expect(lerAgente()).toBe('ACE-03')
  })

  it('não quebra sem armazenamento', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(() => guardarAgente('ACE-03')).not.toThrow()
    expect(lerAgente()).toBe('')
  })
})
