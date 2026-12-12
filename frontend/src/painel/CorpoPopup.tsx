import type { ReactNode } from 'react'
import { BotaoFechar } from './BotaoFechar'
import { Icone } from './Icone'
import './popups.css'
import type { Fato } from './resumo'
import type { Fechar } from './useSobreposicao'

type CorpoPopupProps = {
  origem: string
  titulo: string
  fatos: (Fato & { destaque?: boolean })[]
  explicacao: string
  acao: { texto: string; aoClicar: () => void }
  fechar: Fechar
  children: ReactNode
}

/**
 * Conteúdo comum aos popups: gráfico ou níveis à esquerda; números, "o que isso quer dizer" e
 * o próximo passo à direita. O botão fecha o popup antes de levar ao lugar certo.
 *
 * Exemplo: `<CorpoPopup origem="InfoDengue" titulo="Casos" fatos={fatos} explicacao={texto} acao={acao} fechar={fechar}>...</CorpoPopup>`
 */
export function CorpoPopup(props: CorpoPopupProps) {
  const { origem, titulo, fatos, explicacao, acao, fechar, children } = props
  return (
    <>
      <header className="popup__cabecalho">
        <div>
          <p className="popup__origem">{origem}</p>
          <h2>{titulo}</h2>
        </div>
        <BotaoFechar rotulo="Fechar (Esc)" aoFechar={() => fechar()} />
      </header>
      <div className="popup__colunas">
        <div className="popup__principal">{children}</div>
        <div className="popup__lado">
          <dl className="popup__fatos">
            {fatos.map(({ valor, rotulo, destaque }) => (
              <div key={rotulo}>
                <dt>{rotulo}</dt>
                <dd className={destaque ? 'popup__valor--destaque' : undefined}>{valor}</dd>
              </div>
            ))}
          </dl>
          <div className="popup__explicacao">
            <h3>O que isso quer dizer</h3>
            <p>{explicacao}</p>
          </div>
          <button type="button" className="popup__acao" onClick={() => fechar(acao.aoClicar)}>
            {acao.texto}
            <Icone nome="seta" tamanho={16} />
          </button>
        </div>
      </div>
    </>
  )
}
