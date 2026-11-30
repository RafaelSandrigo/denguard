import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { MockHttpClient } from './api/MockHttpClient'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento #root não encontrado em index.html')

// Composição: as dependências concretas são criadas aqui e injetadas nos componentes.
createRoot(rootElement).render(
  <StrictMode>
    <App http={new MockHttpClient()} />
  </StrictMode>,
)
