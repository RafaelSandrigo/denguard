import { type MouseEvent, useLayoutEffect, useRef, useState } from 'react'
import { Icone } from './Icone'
import { type ItemDaLista, linhasDeBaixo } from './itens'
import { ItemLista } from './ItemLista'
import { ALTURA_ITEM, ESTICA_ATE, itensVisiveis } from './lista'

type ListaAjustadaProps = {
  itens: ItemDaLista[] | null
  verTodas: string
  aoVerTodas: (origem: HTMLElement) => void
  aoSelecionar: (cdSetor: string) => void
  aoPassar: (cdSetor: string | null) => void
}

const LINHAS_DO_ESQUELETO = 8

/**
 * Lista que ocupa a altura livre da coluna: mostra quantos itens inteiros couberem, divide a
 * sobra entre eles e deixa o resto atrás do botão "Ver todas".
 *
 * Exemplo: `<ListaAjustada itens={itens} verTodas="Ver todas (35)" aoVerTodas={abrir} ... />`
 */
export function ListaAjustada(props: ListaAjustadaProps) {
  const { itens, verTodas, aoVerTodas, aoSelecionar, aoPassar } = props
  const { container, altura } = useAlturaDoContainer()
  const total = itens?.length ?? LINHAS_DO_ESQUELETO
  const quantidade = itensVisiveis(altura, total)
  const visiveis = itens?.slice(0, quantidade) ?? null
  const linhas = visiveis ? linhasDeBaixo(visiveis) : []
  const abrir = (evento: MouseEvent<HTMLButtonElement>) => aoVerTodas(evento.currentTarget)

  return (
    <div className="lista" ref={container}>
      <ul
        className="lista__itens"
        style={{ maxHeight: quantidade * ALTURA_ITEM * ESTICA_ATE }}
        aria-busy={itens === null}
      >
        {visiveis
          ? visiveis.map((item, indice) => (
              <li key={item.chave}>
                <ItemLista
                  item={item}
                  linhaDeBaixo={linhas[indice]}
                  aoSelecionar={aoSelecionar}
                  aoPassar={aoPassar}
                />
              </li>
            ))
          : Array.from({ length: quantidade }, (_, indice) => (
              <li key={indice} className="esqueleto" aria-hidden="true">
                <span />
                <span />
              </li>
            ))}
      </ul>
      {itens?.length === 0 && <p className="lateral__subtitulo">Nada por aqui agora.</p>}
      {itens && quantidade < itens.length && (
        <button type="button" className="ver-todas" aria-haspopup="dialog" onClick={abrir}>
          {verTodas}
          <Icone nome="seta" tamanho={16} />
        </button>
      )}
    </div>
  )
}

// A altura do container não depende do conteúdo (flex-basis 0 no CSS): medir não gera laço.
function useAlturaDoContainer() {
  const container = useRef<HTMLDivElement>(null)
  const [altura, setAltura] = useState(0)
  useLayoutEffect(() => {
    const elemento = container.current
    if (!elemento) return
    const medir = () => setAltura(elemento.clientHeight)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  return { container, altura }
}
