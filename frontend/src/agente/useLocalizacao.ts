import { useCallback, useEffect, useState } from 'react'
import type { Localizador, Posicao } from './localizador'

export type EstadoLocalizacao = {
  posicao: Posicao | null
  erro: string | null
  buscando: boolean
  atualizar: () => void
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

  const buscar = useCallback(() => {
    localizador
      .obterPosicao()
      .then((nova) => {
        setPosicao(nova)
        setErro(null)
      })
      .catch((motivo: Error) => setErro(motivo.message))
      .finally(() => setBuscando(false))
  }, [localizador])

  useEffect(buscar, [buscar])

  const atualizar = () => {
    setBuscando(true)
    buscar()
  }

  return { posicao, erro, buscando, atualizar }
}
