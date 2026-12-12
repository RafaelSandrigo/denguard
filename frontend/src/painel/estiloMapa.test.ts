import { describe, expect, it } from 'vitest'
import { umSetor } from '../test/setores'
import { calcularFaixas } from './cores'
import { estiloSetor } from './estiloMapa'

const faixas = calcularFaixas([0.1, 0.3, 0.5, 0.7, 0.9])
const CEGO = umSetor({ cd_setor: 'cego', ponto_cego: true, prioridade: 0.9 })
const COMUM = umSetor({ cd_setor: 'comum', prioridade: 0.1 })

describe('estiloSetor', () => {
  const prioridade = { modo: { tipo: 'prioridade' }, faixas, selecionado: null } as const

  it('pinta pela prioridade e traceja o ponto cego', () => {
    expect(estiloSetor(CEGO, prioridade)).toMatchObject({ fillColor: '#bd0026', dashArray: '5 4' })
    expect(estiloSetor(COMUM, prioridade).dashArray).toBeUndefined()
  })

  it('no filtro de pontos cegos, esmaece os outros', () => {
    const contexto = { ...prioridade, modo: { tipo: 'cegos' } } as const
    expect(estiloSetor(CEGO, contexto).fillColor).toBe('#bd0026')
    expect(estiloSetor(COMUM, contexto).fillOpacity).toBeLessThan(0.3)
  })

  it('no plano, usa a cor da equipe e não a prioridade', () => {
    const modo = { tipo: 'plano', corPorSetor: new Map([['cego', '#0C4256']]) } as const
    expect(estiloSetor(CEGO, { ...prioridade, modo })).toMatchObject({
      fillColor: '#0C4256',
      dashArray: undefined,
    })
    expect(estiloSetor(COMUM, { ...prioridade, modo }).fillOpacity).toBeLessThan(0.3)
  })

  it('o selecionado tem a borda mais grossa', () => {
    expect(estiloSetor(CEGO, { ...prioridade, selecionado: 'cego' })).toMatchObject({
      weight: 4,
      dashArray: undefined,
    })
  })
})
