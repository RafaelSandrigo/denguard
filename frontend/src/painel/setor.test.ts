import { describe, expect, it } from 'vitest'
import { formatarIndice, formatarPercentual, separarRotulo } from './setor'

describe('separarRotulo', () => {
  it('separa o bairro da rua principal', () => {
    expect(separarRotulo('Quemil · Rua Professor Oduvaldo Dossi 2')).toEqual({
      titulo: 'Quemil',
      complemento: 'Rua Professor Oduvaldo Dossi 2',
    })
  })

  it('aceita rótulo só com o bairro', () => {
    expect(separarRotulo('Bairro do Taquari')).toEqual({
      titulo: 'Bairro do Taquari',
      complemento: null,
    })
  })
})

describe('formatarPercentual', () => {
  it('arredonda para inteiro', () => {
    expect(formatarPercentual(0.084)).toBe('8%')
    expect(formatarPercentual(0)).toBe('0%')
  })
})

describe('formatarIndice', () => {
  it('usa vírgula e duas casas', () => {
    expect(formatarIndice(0.9667)).toBe('0,97')
  })
})
