import { useMemo, useReducer, useState } from 'react'
import type { HttpClient } from './api/httpClient'
import {
  fetchAlerta,
  fetchDenunciasPendentes,
  fetchPontosEstrategicos,
  fetchSetores,
} from './api/painelApi'
import { Carregando } from './painel/Carregando'
import { type DadosDoPainel, montarConteudo } from './painel/conteudoLista'
import { calcularFaixas } from './painel/cores'
import { DetalheSetor } from './painel/DetalheSetor'
import { PAINEL_INICIAL, reduzirPainel, tituloDaVista } from './painel/estadoPainel'
import { Indicadores } from './painel/Indicadores'
import { indexarSetores } from './painel/itens'
import { JanelaAberta } from './painel/JanelaAberta'
import { Lateral } from './painel/Lateral'
import { MapaSetores } from './painel/MapaSetores'
import { Navegacao } from './painel/Navegacao'
import './painel/painel.css'
import { Rodape } from './painel/Rodape'
import { Topo } from './painel/Topo'
import { usePlanoSemana } from './painel/usePlanoSemana'
import { useRecurso } from './painel/useRecurso'
import { useTema } from './tema/useTema'

type AppProps = { http: HttpClient }

// Painel da vigilância: "é hora de agir?" nos cards do topo, "onde?" no mapa e na coluna da direita.
function App({ http }: AppProps) {
  const alerta = useRecurso(fetchAlerta, http)
  const setores = useRecurso(fetchSetores, http)
  // Sem Carregando: o mapa abre com os setores e as camadas entram quando chegarem.
  const pontos = useRecurso(fetchPontosEstrategicos, http)
  const denuncias = useRecurso(fetchDenunciasPendentes, http)
  const plano = usePlanoSemana(http)
  const { tema, alternarTema } = useTema()
  const [estado, despachar] = useReducer(reduzirPainel, PAINEL_INICIAL)
  // Setor sob o mouse, no mapa ou numa lista: os dois se destacam juntos.
  const [emFoco, setEmFoco] = useState<string | null>(null)
  const { vista, soCegos, selecionado, aberto } = estado

  const painel = useMemo<DadosDoPainel | null>(() => {
    if (!setores.dados) return null
    const todos = setores.dados.features.map(({ properties }) => properties)
    return {
      setores: setores.dados,
      porCodigo: indexarSetores(todos),
      faixas: calcularFaixas(todos.map(({ prioridade }) => prioridade)),
      denuncias: denuncias.dados,
      plano: plano.plano,
    }
  }, [setores.dados, denuncias.dados, plano.plano])
  const conteudo = useMemo(
    () => painel && montarConteudo(vista, soCegos, painel),
    [painel, vista, soCegos],
  )

  const selecionar = (cdSetor: string | null) => {
    // A linha clicada some da tela sem disparar mouseleave; sem isto o destaque ficaria preso.
    setEmFoco(null)
    despachar({ tipo: 'selecionar', cdSetor })
  }
  const setorDoCodigo = (cdSetor: string | null) =>
    (cdSetor && painel?.porCodigo.get(cdSetor)) || null
  const setor = setorDoCodigo(selecionado)
  const dataReferencia = setores.dados?.data_referencia ?? null

  return (
    <main className="painel">
      <Navegacao
        vista={vista}
        aoIrPara={(destino) => despachar({ tipo: 'irPara', vista: destino })}
        busca={window.location.search}
        tema={tema}
        aoAlternarTema={alternarTema}
      />
      <div className="painel__centro">
        <Topo
          titulo={tituloDaVista(vista)}
          semana={alerta.dados?.se ?? null}
          dataReferencia={dataReferencia}
        />
        <Indicadores
          alerta={alerta}
          pontosCegos={painel && contarCegos(painel)}
          soCegos={soCegos}
          aberto={aberto?.popup ?? null}
          aoAbrir={(popup, origem) => despachar({ tipo: 'abrir', aberto: { popup, origem } })}
          aoAlternarCegos={() => despachar({ tipo: 'alternarCegos' })}
        />
        <div className="painel__palco">
          <Carregando estado={setores} nome="os setores">
            {(dados) => (
              <MapaSetores
                setores={dados}
                faixas={painel?.faixas ?? []}
                pontos={pontos.dados}
                denuncias={denuncias.dados}
                plano={vista === 'plano' ? plano.plano : null}
                soCegos={soCegos}
                selecionado={selecionado}
                emFoco={setorDoCodigo(emFoco)}
                coberto={aberto !== null}
                aoSelecionar={selecionar}
                aoPassar={setEmFoco}
              />
            )}
          </Carregando>
          {aberto && (
            <JanelaAberta
              key={aberto.popup}
              aberto={aberto}
              alerta={alerta.dados}
              conteudo={conteudo}
              plano={plano.plano}
              primeiroDoRanking={painel && primeiroDoRanking(painel)}
              despachar={despachar}
            />
          )}
        </div>
        <Rodape dataReferencia={dataReferencia} />
      </div>
      <aside className="lateral">
        {painel && setor && (
          <DetalheSetor
            key={setor.cd_setor}
            setor={setor}
            totalSetores={painel.porCodigo.size}
            faixas={painel.faixas}
            aoFechar={() => selecionar(null)}
          />
        )}
        {conteudo && !setor && (
          <Lateral
            // Trocar de tela remonta a coluna: a lista nova entra deslizando da direita.
            key={soCegos ? 'cegos' : vista}
            conteudo={conteudo}
            plano={vista === 'plano' ? plano : null}
            pontos={pontos.dados}
            aoAbrir={(popup, origem) => despachar({ tipo: 'abrir', aberto: { popup, origem } })}
            aoSelecionar={selecionar}
            aoPassar={setEmFoco}
          />
        )}
      </aside>
    </main>
  )
}

function contarCegos({ setores }: DadosDoPainel): number {
  return setores.features.filter(({ properties }) => properties.ponto_cego).length
}

function primeiroDoRanking({ setores }: DadosDoPainel): string {
  const todos = setores.features.map(({ properties }) => properties)
  return todos.reduce((a, b) => (b.ranking < a.ranking ? b : a)).cd_setor
}

export default App
