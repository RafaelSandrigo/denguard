import type { ReactNode } from 'react'
import type { HttpClient } from './api/httpClient'
import { fetchAlerta, fetchPontosCegos, fetchRanking, fetchSetores } from './api/painelApi'
import { FaixaAlerta } from './painel/FaixaAlerta'
import { MapaSetores } from './painel/MapaSetores'
import { PontosCegos } from './painel/PontosCegos'
import { Ranking } from './painel/Ranking'
import { Rodape } from './painel/Rodape'
import { type EstadoRecurso, useRecurso } from './painel/useRecurso'

type AppProps = { http: HttpClient }

// Painel da vigilância em 1920×1080: "é hora de agir?" no topo, "onde?" no mapa e na lateral.
function App({ http }: AppProps) {
  const alerta = useRecurso(fetchAlerta, http)
  const setores = useRecurso(fetchSetores, http)
  const ranking = useRecurso(fetchRanking, http)
  const pontosCegos = useRecurso(fetchPontosCegos, http)

  return (
    <main className="painel">
      <header className="painel__marca">
        <h1>Denguard</h1>
        <span>Painel da vigilância · Birigui (SP)</span>
      </header>
      <Carregando estado={alerta} nome="o alerta">
        {(dados) => <FaixaAlerta alerta={dados} />}
      </Carregando>
      <div className="painel__corpo">
        <Carregando estado={setores} nome="os setores">
          {(dados) => <MapaSetores setores={dados} />}
        </Carregando>
        <aside className="lateral">
          <Carregando estado={ranking} nome="o ranking">
            {(dados) => <Ranking setores={dados} />}
          </Carregando>
          <Carregando estado={pontosCegos} nome="os pontos cegos">
            {(dados) => <PontosCegos setores={dados} />}
          </Carregando>
        </aside>
      </div>
      <Rodape dataReferencia={setores.dados?.data_referencia ?? null} />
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
