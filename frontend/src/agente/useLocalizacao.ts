import { useCallback, useEffect, useRef, useState } from 'react'
import type { Localizador, Posicao } from './localizador'

export type EstadoLocalizacao = {
  posicao: Posicao | null
  erro: string | null
  buscando: boolean
  // Devolve a posição nova, ou null se o GPS falhar ou a tentativa tiver sido abandonada.
  atualizar: () => Promise<Posicao | null>
  // Abandona a tentativa em andamento: a resposta dela não muda mais nada.
  cancelar: () => void
}

/**
 * Pede a localização ao abrir a tela e de novo quando o agente toca em "Atualizar".
 *
 * Exemplo: `const { posicao, erro, atualizar } = useLocalizacao(localizador)`
 */
export function useLocalizacao(localizador: Localizador): EstadoLocalizacao {
  const [posicao, setPosicao] = useState<Posicao | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [buscando, setBuscando] = useState(true)

  // Identifica a tentativa atual, para descartar a resposta de uma que a pessoa já abandonou.
  const tentativa = useRef(0)

  const buscar = useCallback(() => {
    const esta = ++tentativa.current
    const abandonada = () => esta !== tentativa.current
    return localizador
      .obterPosicao()
      .then((nova) => {
        if (abandonada()) return null
        setPosicao(nova)
        setErro(null)
        return nova
      })
      .catch((motivo: Error) => {
        if (!abandonada()) setErro(motivo.message)
        return null
      })
      .finally(() => {
        if (!abandonada()) setBuscando(false)
      })
  }, [localizador])

  useEffect(() => {
    void buscar()
  }, [buscar])

  const atualizar = () => {
    setBuscando(true)
    return buscar()
  }

  const cancelar = () => {
    tentativa.current += 1
    setBuscando(false)
  }

  return { posicao, erro, buscando, atualizar, cancelar }
}
