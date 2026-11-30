import type { ReactNode } from 'react'
import type { HttpClient } from './api/httpClient'
import { fetchAlerta, fetchSetores } from './api/painelApi'
import { FaixaAlerta } from './painel/FaixaAlerta'
import { MapaSetores } from './painel/MapaSetores'
import { type EstadoRecurso, useRecurso } from './painel/useRecurso'

type AppProps = { http: HttpClient }

// Painel da vigilância: faixa de alerta e mapa; ranking e detalhe do setor entram em seguida.
function App({ http }: AppProps) {
  const alerta = useRecurso(fetchAlerta, http)
  const setores = useRecurso(fetchSetores, http)

  return (
    <main className="painel">
      <header className="painel__marca">
        <h1>Denguard</h1>
        <span>Painel da vigilância · Birigui (SP)</span>
      </header>
      <Carregando estado={alerta} nome="o alerta">
        {(dados) => <FaixaAlerta alerta={dados} />}
      </Carregando>
      <Carregando estado={setores} nome="os setores">
        {(dados) => <MapaSetores setores={dados} />}
      </Carregando>
    </main>
  )
}

type CarregandoProps<T> = {
  estado: EstadoRecurso<T>
  nome: string
  children: (dados: T) => ReactNode
}

function Carregando<T>({ estado, nome, children }: CarregandoProps<T>) {
  if (estado.erro)
    return (
      <p className="painel__aviso">
        Falha ao carregar {nome}: {estado.erro}
      </p>
    )
  if (!estado.dados) return <p className="painel__aviso">Carregando {nome}…</p>
  return children(estado.dados)
}

export default App
