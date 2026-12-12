import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Navegacao } from './Navegacao'

function renderizar(busca: string): string {
  return renderToStaticMarkup(
    <Navegacao
      vista="geral"
      aoIrPara={() => {}}
      busca={busca}
      tema="claro"
      aoAlternarTema={() => {}}
    />,
  )
}

describe('Navegacao', () => {
  it('leva do painel às telas de campo e à página pública', () => {
    const html = renderizar('')

    expect(html).toContain('href="/agente"')
    expect(html).toContain('href="/denuncia"')
    expect(html).toContain('href="/"')
  })

  it('mantém o ?mock para o plano B da gravação', () => {
    expect(renderizar('?mock')).toContain('href="/?mock"')
  })
})
