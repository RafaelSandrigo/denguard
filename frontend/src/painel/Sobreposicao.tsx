import type { ReactNode } from 'react'
import './sobreposicao.css'
import { type Fechar, useSobreposicao } from './useSobreposicao'

type SobreposicaoProps = {
  origem: HTMLElement
  titulo: string
  variante: 'popup' | 'lista'
  aoFechar: () => void
  children: (fechar: Fechar) => ReactNode
}

/**
 * Janela sobre o mapa, que nasce do botão clicado. O véu borrado cobre só o mapa: a barra, o topo
 * e a coluna da direita continuam nítidos e clicáveis. Clicar no véu, Esc ou X fecham.
 *
 * Exemplo: `<Sobreposicao origem={card} titulo="Casos" variante="popup" aoFechar={fechar}>{(f) => ...}</Sobreposicao>`
 */
export function Sobreposicao({ origem, titulo, variante, aoFechar, children }: SobreposicaoProps) {
  const { cartao, fechando, fechar } = useSobreposicao(origem, aoFechar)
  return (
    <div className={fechando ? 'sobreposicao sobreposicao--saindo' : 'sobreposicao'}>
      {/* Véu separado do cartão: a opacidade dele não pode apagar o cartão junto. */}
      <div className="sobreposicao__veu" onClick={() => fechar()} />
      <div
        ref={cartao}
        className={`sobreposicao__cartao sobreposicao__cartao--${variante}`}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
      >
        {children(fechar)}
      </div>
    </div>
  )
}
