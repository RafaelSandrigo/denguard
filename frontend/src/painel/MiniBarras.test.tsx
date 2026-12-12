import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MiniBarras } from './MiniBarras'

const barras = [111.6, 2.4, 0].map((valor) => ({ valor, cor: 'var(--chuva)', dica: `${valor} mm` }))
const alturasDe = (html: string) =>
  [...html.matchAll(/height:([\d.]+)%/g)].map(([, h]) => Number(h))

describe('MiniBarras', () => {
  it('sem altura mínima, cada barra é proporcional ao maior valor e zero não aparece', () => {
    const html = renderToStaticMarkup(
      <MiniBarras barras={barras} rotulo="Chuva" alturaMinima={0} />,
    )

    const [maior, pequena, zero] = alturasDe(html)
    expect(maior).toBe(100)
    expect(pequena).toBeCloseTo((2.4 / 111.6) * 100)
    expect(zero).toBe(0)
  })

  it('põe a dica na coluna inteira, para a barra zerada também responder ao mouse', () => {
    const html = renderToStaticMarkup(<MiniBarras barras={barras} rotulo="Chuva" />)

    expect(html).toContain('<span class="mini-barras__coluna" title="0 mm">')
  })
})
