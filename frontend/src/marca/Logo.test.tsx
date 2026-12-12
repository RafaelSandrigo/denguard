import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Logo } from './Logo'

describe('Logo', () => {
  it('mostra só o escudo, nas versões clara e escura, para o CSS escolher pelo tema', () => {
    const html = renderToStaticMarkup(<Logo tamanho={32} />)

    expect(html).toContain('denguard-escudo-claro')
    expect(html).toContain('denguard-escudo-escuro')
    expect(html).toContain('logo logo--claro')
    expect(html).toContain('logo logo--escuro')
    expect(html).toContain('height="32"')
  })

  it('carrega as duas versões sob demanda, para baixar só a do tema em uso', () => {
    const html = renderToStaticMarkup(<Logo tamanho={32} />)

    expect(html.match(/loading="lazy"/g)).toHaveLength(2)
  })

  it('o escudo é decorativo, porque o nome ao lado já diz o que é', () => {
    expect(renderToStaticMarkup(<Logo tamanho={32} />)).toContain('alt=""')
  })

  it('em fundo escuro usa sempre a versão escura', () => {
    const html = renderToStaticMarkup(<Logo tamanho={32} fundo="escuro" />)

    expect(html).toContain('denguard-escudo-escuro')
    expect(html).not.toContain('claro')
    expect(html).not.toContain('logo--escuro')
  })

  it('a logo completa traz o nome no texto alternativo e mantém a proporção', () => {
    const html = renderToStaticMarkup(<Logo tamanho={252} versao="completa" />)

    expect(html).toContain('denguard-logo-claro')
    expect(html).toContain('alt="Denguard · Vigilância &amp; Planejamento')
    expect(html).toContain('width="239"')
  })
})
