import type { CSSProperties } from 'react'
import type { ItemDaLista, Marca } from './itens'

type ItemListaProps = {
  item: ItemDaLista
  linhaDeBaixo: string
  comDetalhe?: boolean
  aoSelecionar: (cdSetor: string) => void
  aoPassar?: (cdSetor: string | null) => void
}

/**
 * Linha clicável das listas: marca (posição, equipe ou denúncia), título, linha de baixo e valor.
 * Passar o mouse destaca o setor no mapa.
 *
 * Exemplo: `<ItemLista item={item} linhaDeBaixo="ponto cego · Rua A" aoSelecionar={abrir} />`
 */
export function ItemLista(props: ItemListaProps) {
  const { item, linhaDeBaixo, comDetalhe = false, aoSelecionar, aoPassar } = props
  const { cdSetor, marca, titulo, valor, detalhe } = item
  const cor = marca.tipo === 'posicao' ? marca.cor : undefined
  return (
    <button
      type="button"
      className={cor ? 'item item--faixa' : 'item'}
      style={cor ? ({ '--faixa': cor } as CSSProperties) : undefined}
      // Denúncia fora dos setores não tem para onde levar o mapa.
      disabled={cdSetor === null}
      title={[titulo, linhaDeBaixo, detalhe].filter(Boolean).join('\n')}
      onClick={() => cdSetor && aoSelecionar(cdSetor)}
      onMouseEnter={() => aoPassar?.(cdSetor)}
      onMouseLeave={() => aoPassar?.(null)}
    >
      <MarcaDoItem marca={marca} />
      <span className="item__texto">
        <strong>{titulo}</strong>
        <span>{linhaDeBaixo}</span>
        {comDetalhe && detalhe && <span className="item__detalhe">{detalhe}</span>}
      </span>
      <span className="item__valor">{valor}</span>
    </button>
  )
}

function MarcaDoItem({ marca }: { marca: Marca }) {
  if (marca.tipo === 'denuncia') return <span className="item__marca item__marca--denuncia">!</span>
  if (marca.tipo === 'posicao') return <span className="item__posicao">{marca.texto}</span>
  return (
    <span className="item__marca" style={{ background: marca.cor }}>
      {marca.texto}
    </span>
  )
}
