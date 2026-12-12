import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CampoArmadilha } from './CampoArmadilha'

describe('CampoArmadilha', () => {
  const html = renderToStaticMarkup(<CampoArmadilha valor="" aoMudar={() => {}} />)

  it('usa o nome site, que o bot costuma preencher, e começa vazio', () => {
    expect(html).toContain('name="site"')
    expect(html).toContain('value=""')
  })

  it('sai do foco do teclado e do autopreenchimento do navegador', () => {
    expect(html).toContain('tabindex="-1"')
    expect(html).toContain('autoComplete="off"')
  })

  it('fica fora da árvore de acessibilidade, para leitor de tela não pedir o campo', () => {
    expect(html).toContain('aria-hidden="true"')
  })
})
