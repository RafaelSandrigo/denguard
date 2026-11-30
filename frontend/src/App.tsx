import { type ReactNode, useState } from 'react'
import type { HttpClient } from './api/httpClient'
import { fetchAlerta, fetchPontosCegos, fetchRanking, fetchSetores } from './api/painelApi'
import type { SetoresCollection, SetorProps } from './api/types'
import { DetalheSetor } from './painel/DetalheSetor'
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
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const setor = encontrarSetor(setores.dados, selecionado)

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
          {(dados) => (
            <MapaSetores setores={dados} selecionado={selecionado} aoSelecionar={setSelecionado} />
          )}
        </Carregando>
        <aside className="lateral">
          {setor ? (
            <DetalheSetor setor={setor} aoFechar={() => setSelecionado(null)} />
          ) : (
            <>
              <Carregando estado={ranking} nome="o ranking">
                {(dados) => <Ranking setores={dados} aoSelecionar={setSelecionado} />}
              </Carregando>
              <Carregando estado={pontosCegos} nome="os pontos cegos">
                {(dados) => <PontosCegos setores={dados} aoSelecionar={setSelecionado} />}
              </Carregando>
            </>
          )}
        </aside>
      </div>
      <Rodape dataReferencia={setores.dados?.data_referencia ?? null} />
    </main>
  )
}

function encontrarSetor(
  setores: SetoresCollection | null,
  cdSetor: string | null,
): SetorProps | null {
  if (!setores || !cdSetor) return null
  return (
    setores.features.find(({ properties }) => properties.cd_setor === cdSetor)?.properties ?? null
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
