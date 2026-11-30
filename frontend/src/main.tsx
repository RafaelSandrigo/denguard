import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AgenteApp } from './agente/AgenteApp'
import { LocalizadorNavegador } from './agente/localizador'
import { FetchHttpClient, type HttpClient } from './api/httpClient'
import { MockHttpClient } from './api/MockHttpClient'
import { DenunciaApp } from './denuncia/DenunciaApp'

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

// Três telas, sem biblioteca de rotas: o nginx devolve o index.html para qualquer caminho.
function escolherTela(caminho: string) {
  if (caminho.startsWith('/agente')) {
    return <AgenteApp http={http} localizador={new LocalizadorNavegador()} />
  }
  if (caminho.startsWith('/denuncia')) {
    return <DenunciaApp http={http} localizador={new LocalizadorNavegador()} />
  }
  return <App http={http} />
}

createRoot(rootElement).render(<StrictMode>{escolherTela(window.location.pathname)}</StrictMode>)
