import { useState } from 'react'
import type { HttpClient } from './api/httpClient'
import {
  fetchAlerta,
  fetchDenunciasPendentes,
  fetchPontosEstrategicos,
  fetchSetores,
} from './api/painelApi'
import type { SetoresCollection, SetorProps } from './api/types'
import { Logo } from './marca/Logo'
import { Atalhos } from './painel/Atalhos'
import { Carregando } from './painel/Carregando'
import { FaixaAlerta } from './painel/FaixaAlerta'
import { Lateral } from './painel/Lateral'
import { MapaSetores } from './painel/MapaSetores'
import './painel/painel.css'
import { Rodape } from './painel/Rodape'
import { useRecurso } from './painel/useRecurso'

type AppProps = { http: HttpClient }

// Painel da vigilância em 1920×1080: "é hora de agir?" no topo, "onde?" no mapa e na lateral.
function App({ http }: AppProps) {
  const alerta = useRecurso(fetchAlerta, http)
  const setores = useRecurso(fetchSetores, http)
  // Sem Carregando: o mapa abre com os setores e as camadas entram quando chegarem.
  const pontos = useRecurso(fetchPontosEstrategicos, http)
  const denuncias = useRecurso(fetchDenunciasPendentes, http)
  const [selecionado, setSelecionado] = useState<string | null>(null)

  return (
    <main className="painel">
      <header className="painel__marca">
        <h1>
          <Logo tamanho={28} />
          Denguard
        </h1>
        <span>Painel da vigilância · Birigui (SP)</span>
        <Atalhos busca={window.location.search} />
      </header>
      <Carregando estado={alerta} nome="o alerta">
        {(dados) => <FaixaAlerta alerta={dados} />}
      </Carregando>
      <div className="painel__corpo">
        <Carregando estado={setores} nome="os setores">
          {(dados) => (
            <MapaSetores
              setores={dados}
              pontos={pontos.dados}
              denuncias={denuncias.dados}
              selecionado={selecionado}
              aoSelecionar={setSelecionado}
            />
          )}
        </Carregando>
        <aside className="lateral">
          <Lateral
            http={http}
            setor={encontrarSetor(setores.dados, selecionado)}
            aoSelecionar={setSelecionado}
          />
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

export default App
