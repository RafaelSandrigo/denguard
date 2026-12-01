import type { SetorProps } from '../api/types'
import { corPrioridade, type FaixaPrioridade } from './cores'
import { formatarIndice, pluralizar, separarRotulo } from './setor'

// Enquanto os setores do mapa não chegam não há escala; a barra fica na cor de acento.
const COR_SEM_ESCALA = '#7FD9C4'

type RankingProps = {
  setores: SetorProps[]
  faixas: FaixaPrioridade[] | null
  selecionado: string | null
  aoSelecionar: (cdSetor: string) => void
}

/**
 * Lista "onde agir primeiro": os setores mais prioritários, com o motivo resumido em selos.
 * Clicar num item abre o detalhe do setor e centraliza o mapa nele.
 *
 * Exemplo: `<Ranking setores={await fetchRanking(http)} faixas={faixas} selecionado={cd} aoSelecionar={setSelecionado} />`
 */
export function Ranking({ setores, faixas, selecionado, aoSelecionar }: RankingProps) {
  return (
    <section className="lateral__bloco" aria-label="Ranking de prioridade">
      <h2>Ranking de prioridade</h2>
      <p className="lateral__subtitulo">
        Top {setores.length} setores por prioridade · clique para detalhar
      </p>
      <ol className="ranking">
        {setores.map((setor) => (
          <li key={setor.cd_setor}>
            <ItemRanking
              setor={setor}
              cor={faixas ? corPrioridade(setor.prioridade, faixas) : COR_SEM_ESCALA}
              ativo={setor.cd_setor === selecionado}
              aoSelecionar={aoSelecionar}
            />
          </li>
        ))}
      </ol>
    </section>
  )
}

type ItemRankingProps = {
  setor: SetorProps
  cor: string
  ativo: boolean
  aoSelecionar: (cdSetor: string) => void
}

function ItemRanking({ setor, cor, ativo, aoSelecionar }: ItemRankingProps) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <button
      type="button"
      className={ativo ? 'ranking__item ranking__item--ativo' : 'ranking__item'}
      aria-current={ativo ? 'true' : undefined}
      onClick={() => aoSelecionar(setor.cd_setor)}
    >
      <span className="ranking__posicao">{setor.ranking}º</span>
      <span className="ranking__nome">
        <strong>{titulo}</strong>
        <span className="ranking__detalhe">
          <SelosSetor setor={setor} />
          {complemento && <small>{complemento}</small>}
        </span>
      </span>
      <span className="ranking__barra" aria-hidden="true">
        <i style={{ width: `${setor.prioridade * 100}%`, background: cor }} />
      </span>
      <span className="ranking__prioridade">{formatarIndice(setor.prioridade)}</span>
    </button>
  )
}

function SelosSetor({ setor }: { setor: SetorProps }) {
  return (
    <span className="selos">
      {setor.ponto_cego && <span className="selo selo--cego">ponto cego</span>}
      {setor.foco_estimado && <span className="selo">foco estimado</span>}
      {setor.pe_vencidos > 0 && (
        <span className="selo">{pluralizar(setor.pe_vencidos, 'PE vencido', 'PEs vencidos')}</span>
      )}
    </span>
  )
}
