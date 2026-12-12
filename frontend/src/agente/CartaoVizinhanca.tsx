import type { SetorProps } from '../api/types'
import { formatarPercentual, pluralizar } from '../painel/setor'
import type { PontoProximo } from './geo'

type CartaoVizinhancaProps = {
  erro: string | null
  buscando: boolean
  setor: SetorProps | null
  // Nulo enquanto não se sabe: sem posição ou sem a lista de pontos, "0" seria falso.
  proximos: PontoProximo[] | null
  // Falha ao carregar a lista de pontos estratégicos; o ranking e a cobertura não dependem dela.
  erroPontos?: string | null
  // Ausentes com o local marcado à mão: quem troca o ponto é o "Alterar" do formulário.
  aoAtualizar?: () => void
  aoCorrigir?: () => void
}

/**
 * Números do lugar onde o agente está (ranking, pontos estratégicos a 200 m, cobertura) e os
 * botões para buscar a localização de novo ou corrigi-la no mapa.
 *
 * Exemplo: `<CartaoVizinhanca erro={null} buscando={false} setor={setor} proximos={proximos} aoAtualizar={atualizar} />`
 */
export function CartaoVizinhanca(props: CartaoVizinhancaProps) {
  const { erro, erroPontos, buscando, setor, proximos, aoAtualizar, aoCorrigir } = props
  return (
    <section className="cartao">
      {erro && <p className="aviso aviso--erro">{erro}</p>}
      {erroPontos && (
        <p className="aviso aviso--erro" role="alert">
          Não foi possível carregar os pontos estratégicos próximos. Para tentar de novo, recarregue
          a página.
        </p>
      )}
      {(setor || proximos) && <Numeros setor={setor} proximos={proximos} />}
      {aoAtualizar && (
        <button
          type="button"
          className="botao-secundario"
          onClick={aoAtualizar}
          disabled={buscando}
        >
          Atualizar localização
        </button>
      )}
      {aoCorrigir && (
        <button type="button" className="botao-secundario" onClick={aoCorrigir}>
          Corrigir local
        </button>
      )}
    </section>
  )
}

type NumerosProps = { setor: SetorProps | null; proximos: PontoProximo[] | null }

function Numeros({ setor, proximos }: NumerosProps) {
  return (
    <dl className="numeros">
      {setor && (
        <div>
          <dt>no ranking de prioridade</dt>
          <dd className="texto-alerta">{setor.ranking}º</dd>
        </div>
      )}
      {proximos && <PontosPorPerto proximos={proximos} />}
      {setor && (
        <div>
          <dt>vistoriado em 30 dias</dt>
          <dd>{formatarPercentual(setor.cobertura_30d)}</dd>
        </div>
      )}
    </dl>
  )
}

function PontosPorPerto({ proximos }: { proximos: PontoProximo[] }) {
  const vencidos = proximos.filter(({ vencido }) => vencido).length
  const rotulo = proximos.length === 1 ? 'ponto estratégico' : 'pontos estratégicos'
  return (
    <div>
      <dt>
        {rotulo} a menos de 200 m
        {vencidos > 0 && (
          <strong className="texto-alerta"> · {pluralizar(vencidos, 'vencido', 'vencidos')}</strong>
        )}
      </dt>
      <dd>{proximos.length}</dd>
    </div>
  )
}
