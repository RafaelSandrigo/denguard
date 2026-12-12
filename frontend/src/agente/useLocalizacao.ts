import { useCallback, useEffect, useState } from 'react'
import type { Localizador, Posicao } from './localizador'

export type EstadoLocalizacao = {
  posicao: Posicao | null
  erro: string | null
  buscando: boolean
  // Devolve a posição nova, ou null se o GPS falhar.
  atualizar: () => Promise<Posicao | null>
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

  const buscar = useCallback(
    () =>
      localizador
        .obterPosicao()
        .then((nova) => {
          setPosicao(nova)
          setErro(null)
          return nova
        })
        .catch((motivo: Error) => {
          setErro(motivo.message)
          return null
        })
        .finally(() => setBuscando(false)),
    [localizador],
  )

  useEffect(() => {
    void buscar()
  }, [buscar])

  const atualizar = () => {
    setBuscando(true)
    return buscar()
  }

  return { posicao, erro, buscando, atualizar }
}
