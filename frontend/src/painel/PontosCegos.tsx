import type { SetorProps } from '../api/types'
import { formatarIndice, formatarPercentual, separarRotulo } from './setor'

const CARDS_VISIVEIS = 4

type PontosCegosProps = { setores: SetorProps[]; aoSelecionar: (cdSetor: string) => void }

/**
 * Cards dos pontos cegos: setores de risco estrutural alto onde quase ninguém foi vistoriar.
 * É o achado que o cadastro manual da prefeitura não mostra.
 *
 * Exemplo: `<PontosCegos setores={await fetchPontosCegos(http)} aoSelecionar={setSelecionado} />`
 */
export function PontosCegos({ setores, aoSelecionar }: PontosCegosProps) {
  const restantes = setores.length - CARDS_VISIVEIS
  return (
    <section className="lateral__bloco" aria-label="Pontos cegos">
      <h2>
        Pontos cegos <span className="lateral__contagem">{setores.length}</span>
      </h2>
      <p className="lateral__subtitulo">
        Risco alto e menos de 10% dos imóveis vistoriados em 30 dias
      </p>
      <div className="cegos">
        {setores.slice(0, CARDS_VISIVEIS).map((setor) => (
          <CardPontoCego key={setor.cd_setor} setor={setor} aoSelecionar={aoSelecionar} />
        ))}
      </div>
      {restantes > 0 && (
        <p className="lateral__subtitulo">e mais {restantes} no mapa (borda tracejada)</p>
      )}
    </section>
  )
}

function CardPontoCego({
  setor,
  aoSelecionar,
}: {
  setor: SetorProps
  aoSelecionar: (cdSetor: string) => void
}) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <button type="button" className="cego" onClick={() => aoSelecionar(setor.cd_setor)}>
      <strong>{titulo}</strong>
      {complemento && <small>{complemento}</small>}
      <span className="cego__dados">
        <span>Risco</span>
        <b>{formatarIndice(setor.risco_estrutural)}</b>
        <span>Vistoriados</span>
        <b>{formatarPercentual(setor.cobertura_30d)}</b>
        <span>Domicílios</span>
        <b>{setor.domicilios.toLocaleString('pt-BR')}</b>
      </span>
    </button>
  )
}
