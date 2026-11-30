import type { SetorProps } from '../api/types'
import { formatarIndice, formatarPercentual, separarRotulo } from './setor'

const CARDS_VISIVEIS = 4

/**
 * Cards dos pontos cegos: setores de risco estrutural alto onde quase ninguém foi vistoriar.
 * É o achado que o cadastro manual da prefeitura não mostra.
 *
 * Exemplo: `<PontosCegos setores={await fetchPontosCegos(http)} />`
 */
export function PontosCegos({ setores }: { setores: SetorProps[] }) {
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
          <CardPontoCego key={setor.cd_setor} setor={setor} />
        ))}
      </div>
      {restantes > 0 && (
        <p className="lateral__subtitulo">e mais {restantes} no mapa (borda tracejada)</p>
      )}
    </section>
  )
}

function CardPontoCego({ setor }: { setor: SetorProps }) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <article className="cego">
      <strong>{titulo}</strong>
      {complemento && <small>{complemento}</small>}
      <dl>
        <dt>Risco</dt>
        <dd>{formatarIndice(setor.risco_estrutural)}</dd>
        <dt>Vistoriados</dt>
        <dd>{formatarPercentual(setor.cobertura_30d)}</dd>
        <dt>Domicílios</dt>
        <dd>{setor.domicilios.toLocaleString('pt-BR')}</dd>
      </dl>
    </article>
  )
}
