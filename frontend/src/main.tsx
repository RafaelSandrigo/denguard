import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AgenteApp } from './agente/AgenteApp'
import { LocalizadorNavegador } from './agente/localizador'
import { MockHttpClient } from './api/MockHttpClient'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento #root não encontrado em index.html')

// Composição: as dependências concretas são criadas aqui e injetadas nos componentes.
const http = new MockHttpClient()

// Duas telas, sem biblioteca de rotas: o nginx devolve o index.html para qualquer caminho.
const tela = window.location.pathname.startsWith('/agente') ? (
  <AgenteApp http={http} localizador={new LocalizadorNavegador()} />
) : (
  <App http={http} />
)

createRoot(rootElement).render(<StrictMode>{tela}</StrictMode>)
