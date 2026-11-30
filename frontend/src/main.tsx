import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AgenteApp } from './agente/AgenteApp'
import { LocalizadorNavegador } from './agente/localizador'
import { ClienteHibrido } from './api/ClienteHibrido'
import { FetchHttpClient, type HttpClient } from './api/httpClient'
import { MockHttpClient } from './api/MockHttpClient'
import { DenunciaApp } from './denuncia/DenunciaApp'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento #root não encontrado em index.html')

// Endpoints que o backend já implementa (branch feat/f5-api). O resto (/plano-semana,
// POST /denuncias) sai do mock até existir; quando tudo existir, use só o FetchHttpClient.
const ROTAS_DA_API = [
  '/api/v1/setores',
  '/api/v1/ranking',
  '/api/v1/pontos-cegos',
  '/api/v1/pontos-estrategicos',
  '/api/v1/alerta',
  '/api/v1/visitas',
]

// ?mock na URL força tudo do mock: plano B para a gravação se a API cair.
function criarHttp(): HttpClient {
  const mock = new MockHttpClient()
  if (new URLSearchParams(window.location.search).has('mock')) return mock
  return new ClienteHibrido(new FetchHttpClient(), mock, ROTAS_DA_API)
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
