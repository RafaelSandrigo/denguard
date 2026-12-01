import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Logo } from './Logo'

describe('Logo', () => {
  it('desenha o escudo no tamanho pedido', () => {
    const svg = renderToStaticMarkup(<Logo tamanho={28} />)

    expect(svg).toContain('width="28"')
    expect(svg).toContain('height="28"')
  })

  it('fica fora da árvore de acessibilidade, porque o nome ao lado já diz o que é', () => {
    expect(renderToStaticMarkup(<Logo tamanho={24} />)).toContain('aria-hidden="true"')
  })

  it('usa o contorno escuro, legível no fundo claro, e o centro laranja', () => {
    const svg = renderToStaticMarkup(<Logo tamanho={24} />)

    expect(svg).toContain('stroke="#0F7A6B"')
    expect(svg).toContain('fill="#F0A050"')
  })
})
