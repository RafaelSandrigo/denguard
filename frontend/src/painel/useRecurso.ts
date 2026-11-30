import { useEffect, useState } from 'react'
import type { HttpClient } from '../api/httpClient'

export type EstadoRecurso<T> = { dados: T | null; erro: string | null }

/**
 * Carrega um recurso da API uma vez e guarda o resultado ou a mensagem de erro.
 *
 * Exemplo: `const { dados, erro } = useRecurso(fetchAlerta, http)`
 */
export function useRecurso<T>(
  buscar: (http: HttpClient) => Promise<T>,
  http: HttpClient,
): EstadoRecurso<T> {
  const [estado, setEstado] = useState<EstadoRecurso<T>>({ dados: null, erro: null })

  // Quando `buscar` muda (ex.: outro número de equipes no plano), a resposta da busca anterior
  // pode chegar depois da nova; o cleanup marca a anterior como obsoleta para ela não sobrescrever.
  useEffect(() => {
    let obsoleta = false
    buscar(http)
      .then((dados) => !obsoleta && setEstado({ dados, erro: null }))
      .catch((reason: Error) => !obsoleta && setEstado({ dados: null, erro: reason.message }))
    return () => {
      obsoleta = true
    }
  }, [buscar, http])

  return estado
}
