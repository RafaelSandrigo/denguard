import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { SetorProps } from '../api/types'
import { CartaoVizinhanca } from './CartaoVizinhanca'
import type { PontoProximo } from './geo'

const SETOR = { ranking: 3, cobertura_30d: 0.42 } as SetorProps
const PONTO = { id: 1, nome: 'Borracharia', distancia_m: 80, vencido: false } as PontoProximo

type Situacao = { proximos: PontoProximo[] | null; erroPontos?: string | null }

const cartao = ({ proximos, erroPontos = null }: Situacao) =>
  renderToStaticMarkup(
    <CartaoVizinhanca
      erro={null}
      erroPontos={erroPontos}
      buscando={false}
      setor={SETOR}
      proximos={proximos}
      aoAtualizar={() => {}}
    />,
  )

describe('CartaoVizinhanca com o setor conhecido', () => {
  it('mostra ranking e cobertura enquanto os pontos estratégicos não respondem', () => {
    const html = cartao({ proximos: null })

    expect(html).toContain('3º')
    expect(html).toContain('vistoriado em 30 dias')
    expect(html).not.toContain('a menos de 200 m')
    expect(html).not.toContain('role="alert"')
  })

  it('mostra também os pontos a menos de 200 m quando eles chegam', () => {
    const html = cartao({ proximos: [PONTO] })

    expect(html).toContain('3º')
    expect(html).toContain('ponto estratégico a menos de 200 m')
    expect(html).toContain('<dd>1</dd>')
    expect(html).toContain('vistoriado em 30 dias')
  })

  it('avisa que os pontos falharam sem esconder o resto do cartão', () => {
    const html = cartao({ proximos: null, erroPontos: 'GET /pontos-estrategicos: HTTP 500' })

    expect(html).toContain('Não foi possível carregar os pontos estratégicos')
    expect(html).toContain('role="alert"')
    expect(html).toContain('3º')
    expect(html).toContain('vistoriado em 30 dias')
    expect(html).toContain('Atualizar localização')
    expect(html).not.toContain('a menos de 200 m</dt>')
  })
})
