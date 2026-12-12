import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Atalhos } from './Atalhos'

describe('Atalhos', () => {
  it('leva do painel à página pública e às telas de campo', () => {
    const html = renderToStaticMarkup(<Atalhos busca="" />)

    expect(html).toContain('href="/"')
    expect(html).toContain('href="/agente"')
    expect(html).toContain('href="/denuncia"')
  })
})
