import { type ReactElement, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { FetchHttpClient, type HttpClient } from './api/httpClient'
import { MockHttpClient } from './api/MockHttpClient'
import { telaDoCaminho } from './rotas'
import { SobreApp } from './sobre/SobreApp'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento #root não encontrado em index.html')

// Tudo vai para a API. ?mock na URL troca pelos dados de src/mocks/: plano B para a gravação se
// a API cair. Os JSONs do mock são carregados sob demanda, então sem ?mock nem são baixados.
function criarHttp(): HttpClient {
  if (new URLSearchParams(window.location.search).has('mock')) return new MockHttpClient()
  return new FetchHttpClient()
}

// Composição: as dependências concretas são criadas aqui e injetadas nos componentes.
const http = criarHttp()

// Quatro telas, sem biblioteca de rotas (src/rotas.ts): o nginx devolve o index.html para qualquer
// caminho. As telas de trabalho são baixadas sob demanda: quem abre a página pública não baixa o
// mapa (Leaflet). A pública vem no pacote inicial, porque é a primeira que um visitante novo abre.
async function carregarTela(caminho: string): Promise<ReactElement> {
  const tela = telaDoCaminho(caminho)
  if (tela === 'sobre') return <SobreApp busca={window.location.search} />
  if (tela === 'painel') {
    const { default: App } = await import('./App')
    return <App http={http} />
  }
  const { LocalizadorNavegador } = await import('./agente/localizador')
  const { LocalizadorComPrazo } = await import('./local/LocalizadorComPrazo')
  const localizador = new LocalizadorComPrazo(new LocalizadorNavegador())
  if (tela === 'agente') {
    const { AgenteApp } = await import('./agente/AgenteApp')
    return <AgenteApp http={http} localizador={localizador} />
  }
  const { DenunciaApp } = await import('./denuncia/DenunciaApp')
  return <DenunciaApp http={http} localizador={localizador} />
}

const raiz = createRoot(rootElement)
void carregarTela(window.location.pathname).then((tela) =>
  raiz.render(<StrictMode>{tela}</StrictMode>),
)
