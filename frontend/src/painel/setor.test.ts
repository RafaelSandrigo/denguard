import { describe, expect, it } from 'vitest'
import { escaparHtml, formatarIndice, formatarPercentual, pluralizar, separarRotulo } from './setor'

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

describe('pluralizar', () => {
  it('usa o singular só para 1', () => {
    expect(pluralizar(1, 'PE vencido', 'PEs vencidos')).toBe('1 PE vencido')
    expect(pluralizar(2, 'PE vencido', 'PEs vencidos')).toBe('2 PEs vencidos')
    expect(pluralizar(0, 'ponto', 'pontos')).toBe('0 pontos')
  })
})

describe('formatarIndice', () => {
  it('usa vírgula e duas casas', () => {
    expect(formatarIndice(0.9667)).toBe('0,97')
  })
})

describe('escaparHtml', () => {
  it('neutraliza tags e aspas', () => {
    expect(escaparHtml(`Rua <img src=x onerror="alert(1)"> & 'Cia'`)).toBe(
      'Rua &lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;Cia&#39;',
    )
  })
})
