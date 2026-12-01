import { describe, expect, it } from 'vitest'
import { FATORES, TITULO_DA_PAGINA } from './conteudo'

describe('conteúdo da página pública', () => {
  it('usa os pesos da view prioridade_setor, que somam 100%', () => {
    expect(FATORES.map(({ peso }) => peso)).toEqual([40, 30, 20, 10])
    expect(FATORES.reduce((soma, { peso }) => soma + peso, 0)).toBe(100)
  })

  it('tem título com o nome do projeto', () => {
    expect(TITULO_DA_PAGINA).toMatch(/^Denguard/)
  })
})
