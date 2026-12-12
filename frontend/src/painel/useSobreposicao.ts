import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { calcularFlip, retanguloCentral } from './flip'

// Mesma duração da animação de saída em sobreposicao.css: só depois dela o popup é desmontado.
const DURACAO_SAIDA_MS = 260
const FOCAVEIS = 'a[href], button:not([disabled])'

export type Fechar = (depois?: () => void) => void

type Sobreposicao = {
  cartao: RefObject<HTMLDivElement | null>
  fechando: boolean
  fechar: Fechar
}

/**
 * Comportamento comum aos popups e à lista completa: nascem do botão clicado (FLIP), fecham
 * voltando para ele, prendem o Tab, fecham no Esc e devolvem o foco.
 *
 * Exemplo: `const { cartao, fechando, fechar } = useSobreposicao(card, () => setAberto(null))`
 */
export function useSobreposicao(origem: HTMLElement, aoFechar: () => void): Sobreposicao {
  const cartao = useRef<HTMLDivElement>(null)
  const saida = useRef<number | undefined>(undefined)
  const [fechando, setFechando] = useState(false)

  const fechar = useCallback<Fechar>(
    (depois) => {
      if (saida.current !== undefined) return
      if (cartao.current) aplicarFlip(origem, cartao.current)
      setFechando(true)
      saida.current = window.setTimeout(() => {
        origem.focus({ preventScroll: true })
        aoFechar()
        depois?.()
      }, DURACAO_SAIDA_MS)
    },
    [origem, aoFechar],
  )

  // Antes da primeira pintura: a animação de entrada já começa em cima do botão.
  useLayoutEffect(() => {
    if (!cartao.current) return
    aplicarFlip(origem, cartao.current)
    cartao.current.focus({ preventScroll: true })
  }, [origem])

  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') fechar()
      if (evento.key === 'Tab' && cartao.current) prenderTab(evento, cartao.current)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [fechar])

  useEffect(
    () => () => {
      window.clearTimeout(saida.current)
      saida.current = undefined
    },
    [],
  )

  return { cartao, fechando, fechar }
}

function aplicarFlip(origem: HTMLElement, cartao: HTMLElement): void {
  const container = cartao.parentElement
  if (!container) return
  const alvo = retanguloCentral(
    container.getBoundingClientRect(),
    cartao.offsetWidth,
    cartao.offsetHeight,
  )
  const { dx, dy, sx, sy } = calcularFlip(origem.getBoundingClientRect(), alvo)
  cartao.style.setProperty('--dx', `${dx}px`)
  cartao.style.setProperty('--dy', `${dy}px`)
  cartao.style.setProperty('--sx', String(sx))
  cartao.style.setProperty('--sy', String(sy))
}

function prenderTab(evento: KeyboardEvent, cartao: HTMLElement): void {
  const focaveis = [...cartao.querySelectorAll<HTMLElement>(FOCAVEIS)]
  if (focaveis.length === 0) return
  const primeiro = focaveis[0]
  const ultimo = focaveis[focaveis.length - 1]
  const atual = document.activeElement
  const fora = !cartao.contains(atual)
  const voltando = evento.shiftKey && (atual === primeiro || atual === cartao || fora)
  const avancando = !evento.shiftKey && (atual === ultimo || fora)
  if (!voltando && !avancando) return
  evento.preventDefault()
  ;(voltando ? ultimo : primeiro).focus()
}
