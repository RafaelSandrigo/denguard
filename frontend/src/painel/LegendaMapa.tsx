import { useState } from 'react'
import type { DenunciasCollection, PlanoSemana, PontosEstrategicosCollection } from '../api/types'
import { corEquipe, type FaixaPrioridade } from './cores'
import { CATEGORIAS, categoriasPresentes } from './pontos'
import { pluralizar } from './setor'

type LegendaMapaProps = {
  faixas: FaixaPrioridade[]
  // Preenchido só na tela do plano, onde a cor do setor é a da equipe.
  plano: PlanoSemana | null
  // Nulo quando a camada está desligada: a legenda não explica o que não está no mapa.
  pontos: PontosEstrategicosCollection | null
  denuncias: DenunciasCollection | null
}

/**
 * Legenda do mapa, aberta por padrão: cores dos setores, pontos estratégicos e denúncias.
 *
 * Exemplo: `<LegendaMapa faixas={faixas} plano={null} pontos={pontos} denuncias={denuncias} />`
 */
export function LegendaMapa({ faixas, plano, pontos, denuncias }: LegendaMapaProps) {
  const [completa, setCompleta] = useState(true)
  return (
    <section className="legenda" aria-label="Legenda do mapa">
      <button
        type="button"
        className="legenda__titulo"
        aria-expanded={completa}
        onClick={() => setCompleta(!completa)}
      >
        {plano ? 'Equipes da semana' : 'Prioridade do setor'}
        <span>{completa ? 'esconder' : 'legenda completa'}</span>
      </button>
      {plano ? <LegendaEquipes plano={plano} /> : <LegendaPrioridade faixas={faixas} />}
      {completa && (
        <>
          {!plano && (
            <span className="legenda__linha">
              <i className="legenda__cego" /> Ponto cego · risco alto, quase sem vistoria
            </span>
          )}
          {pontos && <LegendaPontos pontos={pontos} />}
          {denuncias && <LegendaDenuncias total={denuncias.features.length} />}
        </>
      )}
    </section>
  )
}

function LegendaPrioridade({ faixas }: { faixas: FaixaPrioridade[] }) {
  return (
    <span className="legenda__faixas">
      {faixas.map(({ cor, rotulo }) => (
        <span key={cor} title={rotulo}>
          <i style={{ background: cor }} />
          {rotulo.replace(' ou mais', '+')}
        </span>
      ))}
    </span>
  )
}

function LegendaEquipes({ plano }: { plano: PlanoSemana }) {
  return (
    <span className="legenda__equipes">
      {plano.equipes.map(({ equipe }) => (
        <span key={equipe}>
          <i style={{ background: corEquipe(equipe) }} /> Equipe {equipe}
        </span>
      ))}
    </span>
  )
}

// Situação dos pontos estratégicos e só as letras das categorias que aparecem no mapa.
function LegendaPontos({ pontos }: { pontos: PontosEstrategicosCollection }) {
  const categorias = categoriasPresentes(pontos.features.map(({ properties }) => properties))
  return (
    <>
      <strong className="legenda__subtitulo">Pontos estratégicos</strong>
      <span className="legenda__situacoes">
        <span>
          <b className="pe pe--em-dia" /> em dia
        </span>
        <span>
          <b className="pe pe--vencido" /> vencido
        </span>
        <span>
          <b className="pe pe--neutro pe--aproximado" /> local aproximado
        </span>
      </span>
      <span className="legenda__categorias">
        {categorias.map((categoria) => (
          <span key={categoria}>
            <b>{CATEGORIAS[categoria].letra}</b> {CATEGORIAS[categoria].nome}
          </span>
        ))}
      </span>
    </>
  )
}

function LegendaDenuncias({ total }: { total: number }) {
  return (
    <span className="legenda__linha legenda__linha--denuncias">
      <b className="denuncia">!</b>
      {pluralizar(total, 'denúncia pendente', 'denúncias pendentes')} de moradores
    </span>
  )
}
