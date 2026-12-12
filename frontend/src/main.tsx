import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AgenteApp } from './agente/AgenteApp'
import { LocalizadorNavegador } from './agente/localizador'
import { FetchHttpClient, type HttpClient } from './api/httpClient'
import { MockHttpClient } from './api/MockHttpClient'
import { DenunciaApp } from './denuncia/DenunciaApp'
import { LocalizadorComPrazo } from './local/LocalizadorComPrazo'
import { ImprimirPlanoApp } from './plano/ImprimirPlanoApp'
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

const localizador = new LocalizadorComPrazo(new LocalizadorNavegador())

// Cinco telas, sem biblioteca de rotas (src/rotas.ts): o nginx devolve o index.html para qualquer caminho.
function escolherTela(caminho: string) {
  const tela = telaDoCaminho(caminho)
  if (tela === 'agente') return <AgenteApp http={http} localizador={localizador} />
  if (tela === 'denuncia') return <DenunciaApp http={http} localizador={localizador} />
  if (tela === 'painel') return <App http={http} />
  if (tela === 'plano-imprimir') {
    return <ImprimirPlanoApp http={http} busca={window.location.search} />
  }
  return <SobreApp busca={window.location.search} />
}

createRoot(rootElement).render(<StrictMode>{escolherTela(window.location.pathname)}</StrictMode>)
