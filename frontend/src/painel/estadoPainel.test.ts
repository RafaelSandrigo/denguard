import { describe, expect, it } from 'vitest'
import { type EstadoPainel, PAINEL_INICIAL, reduzirPainel, tituloDaVista } from './estadoPainel'

const ABERTO: EstadoPainel = {
  vista: 'geral',
  soCegos: true,
  selecionado: '350650805000231',
  aberto: { popup: 'lista', origem: {} as HTMLElement },
}

describe('reduzirPainel', () => {
  it('trocar de tela fecha popup, seleção e filtro', () => {
    expect(reduzirPainel(ABERTO, { tipo: 'irPara', vista: 'plano' })).toEqual({
      ...PAINEL_INICIAL,
      vista: 'plano',
    })
  })

  it('o filtro de pontos cegos liga, desliga e volta para a visão geral', () => {
    const ligado = reduzirPainel(
      { ...PAINEL_INICIAL, vista: 'denuncias' },
      { tipo: 'alternarCegos' },
    )
    expect(ligado).toEqual({ ...PAINEL_INICIAL, soCegos: true })
    expect(reduzirPainel(ligado, { tipo: 'alternarCegos' }).soCegos).toBe(false)
  })

  it('"ver pontos cegos" não desliga o filtro já ligado', () => {
    expect(reduzirPainel(ABERTO, { tipo: 'verCegos' }).soCegos).toBe(true)
  })

  it('escolher um setor fecha a lista completa e mantém a tela', () => {
    const depois = reduzirPainel(ABERTO, { tipo: 'selecionar', cdSetor: '1' })
    expect(depois).toMatchObject({ selecionado: '1', aberto: null, soCegos: true })
  })

  it('abrir o setor mais prioritário volta para a visão geral sem filtro', () => {
    expect(reduzirPainel(ABERTO, { tipo: 'verNaVisaoGeral', cdSetor: '1' })).toEqual({
      ...PAINEL_INICIAL,
      selecionado: '1',
    })
  })

  it('abre e fecha o popup sem mexer no resto', () => {
    const fechado = reduzirPainel(ABERTO, { tipo: 'fechar' })
    expect(fechado).toEqual({ ...ABERTO, aberto: null })
    expect(reduzirPainel(fechado, { tipo: 'abrir', aberto: ABERTO.aberto! })).toEqual(ABERTO)
  })
})

describe('tituloDaVista', () => {
  it('nomeia as três telas', () => {
    expect(tituloDaVista('geral')).toBe('Visão geral')
    expect(tituloDaVista('denuncias')).toBe('Denúncias dos moradores')
  })
})
