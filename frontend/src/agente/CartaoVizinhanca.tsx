import type { SetorProps } from '../api/types'
import { formatarPercentual, pluralizar } from '../painel/setor'
import type { PontoProximo } from './geo'

type CartaoVizinhancaProps = {
  erro: string | null
  buscando: boolean
  setor: SetorProps | null
  // Nulo enquanto não se sabe: sem posição ou sem a lista de pontos, "0" seria falso.
  proximos: PontoProximo[] | null
  aoAtualizar: () => void
}

/**
 * Números do lugar onde o agente está (ranking, pontos estratégicos a 200 m, cobertura) e o
 * botão para buscar a localização de novo.
 *
 * Exemplo: `<CartaoVizinhanca erro={null} buscando={false} setor={setor} proximos={proximos} aoAtualizar={atualizar} />`
 */
export function CartaoVizinhanca(props: CartaoVizinhancaProps) {
  const { erro, buscando, setor, proximos, aoAtualizar } = props
  return (
    <section className="cartao">
      {erro && <p className="aviso aviso--erro">{erro}</p>}
      {proximos && <Numeros setor={setor} proximos={proximos} />}
      <button type="button" className="botao-secundario" onClick={aoAtualizar} disabled={buscando}>
        Atualizar localização
      </button>
    </section>
  )
}

function Numeros({ setor, proximos }: { setor: SetorProps | null; proximos: PontoProximo[] }) {
  const vencidos = proximos.filter(({ vencido }) => vencido).length
  const rotulo = proximos.length === 1 ? 'ponto estratégico' : 'pontos estratégicos'
  return (
    <dl className="numeros">
      {setor && (
        <div>
          <dt>no ranking de prioridade</dt>
          <dd className="texto-alerta">{setor.ranking}º</dd>
        </div>
      )}
      <div>
        <dt>
          {rotulo} a menos de 200 m
          {vencidos > 0 && (
            <strong className="texto-alerta">
              {' '}
              · {pluralizar(vencidos, 'vencido', 'vencidos')}
            </strong>
          )}
        </dt>
        <dd>{proximos.length}</dd>
      </div>
      {setor && (
        <div>
          <dt>vistoriado em 30 dias</dt>
          <dd>{formatarPercentual(setor.cobertura_30d)}</dd>
        </div>
      )}
    </dl>
  )
}
