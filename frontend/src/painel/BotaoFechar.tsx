import { Icone } from './Icone'

type BotaoFecharProps = { rotulo: string; aoFechar: () => void }

/**
 * X redondo dos popups e do detalhe do setor.
 *
 * Exemplo: `<BotaoFechar rotulo="Fechar detalhe" aoFechar={fechar} />`
 */
export function BotaoFechar({ rotulo, aoFechar }: BotaoFecharProps) {
  return (
    <button
      type="button"
      className="botao-fechar"
      onClick={aoFechar}
      aria-label={rotulo}
      title={rotulo}
    >
      <Icone nome="fechar" tamanho={18} />
    </button>
  )
}
