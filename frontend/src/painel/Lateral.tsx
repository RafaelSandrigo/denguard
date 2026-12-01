import { useState } from 'react'
import type { HttpClient } from '../api/httpClient'
import { fetchPontosCegos, fetchRanking } from '../api/painelApi'
import type { SetorProps } from '../api/types'
import { Carregando } from './Carregando'
import type { FaixaPrioridade } from './cores'
import { DetalheSetor } from './DetalheSetor'
import './lateral.css'
import { PlanoSemana } from './PlanoSemana'
import { PontosCegos } from './PontosCegos'
import { Ranking } from './Ranking'
import { useRecurso } from './useRecurso'

type Aba = 'prioridades' | 'plano'

type LateralProps = {
  http: HttpClient
  faixas: FaixaPrioridade[] | null
  setor: SetorProps | null
  aoSelecionar: (cdSetor: string | null) => void
}

/**
 * Coluna da direita: o detalhe do setor escolhido no topo e, abaixo, as abas de prioridades e
 * plano da semana, que continuam à mão para escolher outro setor.
 *
 * Exemplo: `<Lateral http={http} faixas={faixas} setor={setorSelecionado} aoSelecionar={setSelecionado} />`
 */
export function Lateral({ http, faixas, setor, aoSelecionar }: LateralProps) {
  const [aba, setAba] = useState<Aba>('prioridades')
  return (
    <>
      {setor && <DetalheSetor setor={setor} faixas={faixas} aoFechar={() => aoSelecionar(null)} />}
      <div className="lateral__abas">
        <nav className="abas" aria-label="Seções da lateral">
          <BotaoAba ativa={aba === 'prioridades'} aoClicar={() => setAba('prioridades')}>
            Prioridades
          </BotaoAba>
          <BotaoAba ativa={aba === 'plano'} aoClicar={() => setAba('plano')}>
            Plano da semana
          </BotaoAba>
        </nav>
        {aba === 'prioridades' ? (
          <Prioridades
            http={http}
            faixas={faixas}
            selecionado={setor?.cd_setor ?? null}
            aoSelecionar={aoSelecionar}
          />
        ) : (
          <PlanoSemana http={http} aoSelecionar={aoSelecionar} />
        )}
      </div>
    </>
  )
}

type BotaoAbaProps = { ativa: boolean; aoClicar: () => void; children: string }

function BotaoAba({ ativa, aoClicar, children }: BotaoAbaProps) {
  return (
    <button
      type="button"
      className={ativa ? 'aba aba--ativa' : 'aba'}
      aria-pressed={ativa}
      onClick={aoClicar}
    >
      {children}
    </button>
  )
}

type PrioridadesProps = {
  http: HttpClient
  faixas: FaixaPrioridade[] | null
  selecionado: string | null
  aoSelecionar: (cdSetor: string) => void
}

function Prioridades({ http, faixas, selecionado, aoSelecionar }: PrioridadesProps) {
  const ranking = useRecurso(fetchRanking, http)
  const pontosCegos = useRecurso(fetchPontosCegos, http)
  return (
    <>
      <Carregando estado={ranking} nome="o ranking">
        {(dados) => (
          <Ranking
            setores={dados}
            faixas={faixas}
            selecionado={selecionado}
            aoSelecionar={aoSelecionar}
          />
        )}
      </Carregando>
      <Carregando estado={pontosCegos} nome="os pontos cegos">
        {(dados) => <PontosCegos setores={dados} aoSelecionar={aoSelecionar} />}
      </Carregando>
    </>
  )
}
