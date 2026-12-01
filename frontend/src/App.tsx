import { useMemo, useState } from 'react'
import type { HttpClient } from './api/httpClient'
import {
  fetchAlerta,
  fetchDenunciasPendentes,
  fetchPontosEstrategicos,
  fetchSetores,
} from './api/painelApi'
import type { SetoresCollection, SetorProps } from './api/types'
import { Cabecalho } from './painel/Cabecalho'
import { Carregando } from './painel/Carregando'
import { calcularFaixas } from './painel/cores'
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
  // Uma escala só para o mapa, o ranking e o detalhe: a mesma cor quer dizer a mesma faixa.
  const faixas = useMemo(
    () =>
      setores.dados
        ? calcularFaixas(setores.dados.features.map(({ properties }) => properties.prioridade))
        : null,
    [setores.dados],
  )

  return (
    <div className="painel">
      <Cabecalho dataReferencia={setores.dados?.data_referencia ?? null} />
      <Carregando estado={alerta} nome="o alerta">
        {(dados) => <FaixaAlerta alerta={dados} />}
      </Carregando>
      <main className="painel__corpo">
        <Carregando estado={setores} nome="os setores">
          {(dados) =>
            faixas && (
              <MapaSetores
                setores={dados}
                faixas={faixas}
                pontos={pontos.dados}
                denuncias={denuncias.dados}
                selecionado={selecionado}
                aoSelecionar={setSelecionado}
              />
            )
          }
        </Carregando>
        <aside className="lateral" aria-label="Setores prioritários">
          <Lateral
            http={http}
            faixas={faixas}
            setor={encontrarSetor(setores.dados, selecionado)}
            aoSelecionar={setSelecionado}
          />
        </aside>
      </main>
      <Rodape />
    </div>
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
