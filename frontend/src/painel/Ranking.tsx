import type { SetorProps } from '../api/types'
import { formatarIndice, pluralizar, separarRotulo } from './setor'

type RankingProps = { setores: SetorProps[]; aoSelecionar: (cdSetor: string) => void }

/**
 * Lista "onde agir primeiro": os setores mais prioritários, com o motivo resumido em selos.
 * Clicar num item abre o detalhe do setor e centraliza o mapa nele.
 *
 * Exemplo: `<Ranking setores={await fetchRanking(http)} aoSelecionar={setSelecionado} />`
 */
export function Ranking({ setores, aoSelecionar }: RankingProps) {
  return (
    <section className="lateral__bloco" aria-label="Ranking de prioridade">
      <h2>Onde agir primeiro</h2>
      <p className="lateral__subtitulo">
        Top {setores.length} setores por prioridade · clique para detalhar
      </p>
      <ol className="ranking">
        {setores.map((setor) => (
          <li key={setor.cd_setor}>
            <ItemRanking setor={setor} aoSelecionar={aoSelecionar} />
          </li>
        ))}
      </ol>
    </section>
  )
}

function ItemRanking({
  setor,
  aoSelecionar,
}: {
  setor: SetorProps
  aoSelecionar: (cdSetor: string) => void
}) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <button type="button" className="ranking__item" onClick={() => aoSelecionar(setor.cd_setor)}>
      <span className="ranking__posicao">{setor.ranking}º</span>
      <span className="ranking__nome">
        <strong>{titulo}</strong>
        <span className="ranking__detalhe">
          <SelosSetor setor={setor} />
          {complemento && <small>{complemento}</small>}
        </span>
      </span>
      <span className="ranking__prioridade">
        {formatarIndice(setor.prioridade)}
        <i style={{ width: `${setor.prioridade * 100}%` }} />
      </span>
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
