import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Coordenada } from '../agente/geo'
import type { SetoresCollection } from '../api/types'
import { SETORES_DO_CENTRO } from '../test/setoresDoCentro'
import { CENTRO_DE_BIRIGUI } from './birigui'
import { BotaoConfirmar } from './BotaoConfirmar'
import { CartaoEscolha } from './CartaoEscolha'
import { EscolhaLocal } from './EscolhaLocal'

// O Leaflet precisa de um navegador; o fake só marca o lugar do mapa.
vi.mock('./MapaEscolha', () => ({
  MapaEscolha: function FakeMapaEscolha() {
    return <div />
  },
}))

const EM_SAO_PAULO = { lat: -23.55, lon: -46.63 }
const nada = () => {}

function escolha(ponto: Coordenada | null, setores: SetoresCollection | null = SETORES_DO_CENTRO) {
  const cartao = renderToStaticMarkup(<CartaoEscolha ponto={ponto} setores={setores} />)
  const botao = renderToStaticMarkup(
    <BotaoConfirmar ponto={ponto} setores={setores} aoConfirmar={nada} />,
  )
  return { cartao, botao }
}

describe('escolha do local no mapa', () => {
  it('sem ponto, pede o toque e não mostra local', () => {
    const { cartao, botao } = escolha(null)

    expect(botao).toContain('disabled=""')
    expect(botao).toContain('Toque no mapa para marcar o local')
    expect(cartao).not.toContain('Local escolhido')
  })

  it('com o ponto dentro, mostra o nome do setor e libera a confirmação', () => {
    const { cartao, botao } = escolha(CENTRO_DE_BIRIGUI)

    expect(cartao).toContain('Local escolhido: <strong>Centro</strong><small>Rua A</small>')
    expect(botao).toContain('Confirmar este local')
    expect(botao).not.toContain('disabled')
  })

  it('com o ponto fora, avisa e desativa a confirmação', () => {
    const { cartao, botao } = escolha(EM_SAO_PAULO)

    expect(cartao).toContain('Esse ponto está fora de Birigui')
    expect(botao).toContain('disabled=""')
    expect(botao).toContain('aria-describedby="cartao-escolha"')
  })

  it('sem os setores, confirma sem inventar o nome do setor', () => {
    const { cartao, botao } = escolha(CENTRO_DE_BIRIGUI, null)

    expect(cartao).toContain('nome do setor não está disponível')
    expect(botao).not.toContain('disabled')
  })
})

describe('EscolhaLocal', () => {
  const tela = (inicial: Coordenada | null) =>
    renderToStaticMarkup(
      <EscolhaLocal
        contexto="Visita de campo"
        motivo="gps"
        erro={null}
        inicial={inicial}
        setores={SETORES_DO_CENTRO}
        tentandoGps={false}
        aoConfirmar={nada}
        aoTentarGps={nada}
      />,
    )

  it('mostra a marca e o contexto acima do título', () => {
    const html = tela(null)

    expect(html).toContain('<strong>Denguard</strong><span>· Visita de campo</span>')
    expect(html).toContain('class="logo logo--claro"')
    expect(html.indexOf('Denguard')).toBeLessThan(html.indexOf('Onde fica o local?'))
  })

  it('não oferece mais um ponto de demonstração', () => {
    expect(tela(null)).not.toMatch(/demonstra/i)
  })

  it('abre sem ponto marcado quando não há local', () => {
    expect(tela(null)).toContain('Toque no mapa para marcar o local')
  })

  it('abre com o local atual já marcado, para correção', () => {
    expect(tela(CENTRO_DE_BIRIGUI)).toContain('Local escolhido')
  })
})
