import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AgenteApp } from '../agente/AgenteApp'
import { DenunciaApp } from '../denuncia/DenunciaApp'
import { FakeHttpClient } from '../test/FakeHttpClient'
import { FakeLocalizador } from '../test/FakeLocalizador'

// O Leaflet precisa de um navegador; os fakes só marcam o lugar dos mapas.
vi.mock('./MapaEscolha', () => ({
  MapaEscolha: function FakeMapaEscolha() {
    return <div />
  },
}))
vi.mock('../denuncia/MiniMapa', () => ({
  MiniMapa: function FakeMiniMapa() {
    return <div />
  },
}))

const http = new FakeHttpClient({})
const semResposta = new FakeLocalizador(null)

describe('telas de campo enquanto o GPS não responde', () => {
  it.each([
    ['agente', <AgenteApp key="agente" http={http} localizador={semResposta} />],
    ['denúncia', <DenunciaApp key="denuncia" http={http} localizador={semResposta} />],
  ])('a tela de %s oferece marcar no mapa sem esperar', (_tela, elemento) => {
    const html = renderToStaticMarkup(elemento)

    expect(html).toContain('Buscando sua localização…')
    expect(html).toContain('Marcar no mapa agora')
  })
})
