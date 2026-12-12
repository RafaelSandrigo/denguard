import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SobreApp } from './SobreApp'

describe('SobreApp', () => {
  it('leva ao painel e às telas de campo', () => {
    const html = renderToStaticMarkup(<SobreApp busca="" />)

    expect(html).toContain('href="/painel"')
    expect(html).toContain('href="/agente"')
    expect(html).toContain('href="/denuncia"')
  })

  it('mantém o ?mock nos links para o plano B da gravação', () => {
    const html = renderToStaticMarkup(<SobreApp busca="?mock" />)

    expect(html).toContain('href="/painel?mock"')
    expect(html).toContain('href="/agente?mock"')
    expect(html).toContain('href="/denuncia?mock"')
  })
})
