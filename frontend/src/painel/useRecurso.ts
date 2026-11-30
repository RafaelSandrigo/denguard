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

  useEffect(() => {
    buscar(http)
      .then((dados) => setEstado({ dados, erro: null }))
      .catch((reason: Error) => setEstado({ dados: null, erro: reason.message }))
  }, [buscar, http])

  return estado
}
