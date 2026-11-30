import type { SetorProps } from '../api/types'
import { formatarIndice, separarRotulo } from './setor'

/**
 * Lista "onde agir primeiro": os setores mais prioritários, com o motivo resumido em selos.
 *
 * Exemplo: `<Ranking setores={await fetchRanking(http)} />`
 */
export function Ranking({ setores }: { setores: SetorProps[] }) {
  return (
    <section className="lateral__bloco" aria-label="Ranking de prioridade">
      <h2>Onde agir primeiro</h2>
      <p className="lateral__subtitulo">Top {setores.length} setores por prioridade</p>
      <ol className="ranking">
        {setores.map((setor) => (
          <ItemRanking key={setor.cd_setor} setor={setor} />
        ))}
      </ol>
    </section>
  )
}

function ItemRanking({ setor }: { setor: SetorProps }) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <li className="ranking__item">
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
    </li>
  )
}

function SelosSetor({ setor }: { setor: SetorProps }) {
  return (
    <span className="selos">
      {setor.ponto_cego && <span className="selo selo--cego">ponto cego</span>}
      {setor.foco_estimado && <span className="selo">foco estimado</span>}
      {setor.pe_vencidos > 0 && <span className="selo">{setor.pe_vencidos} PE vencido(s)</span>}
    </span>
  )
}
