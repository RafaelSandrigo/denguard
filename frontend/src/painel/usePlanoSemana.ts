import { useCallback, useEffect, useState } from 'react'
import type { HttpClient } from '../api/httpClient'
import { fetchPlanoSemana } from '../api/painelApi'
import type { PlanoSemana } from '../api/types'
import { useRecurso } from './useRecurso'

// Padrão do GET /plano-semana sem parâmetro (CONTRATO_API.md): 4 equipes × 4 setores.
const PADRAO: ParametrosPlano = { equipes: 4, setoresPorEquipe: 4 }
const ESPERA_MS = 300

export type ParametrosPlano = { equipes: number; setoresPorEquipe: number }

export type EstadoPlano = {
  parametros: ParametrosPlano
  aoMudar: (parametros: ParametrosPlano) => void
  plano: PlanoSemana | null
  erro: string | null
  carregando: boolean
}

// O erro vem junto com o pedido que o causou, para sumir assim que a pessoa pedir outro plano.
type Resposta = { pedido: ParametrosPlano; plano: PlanoSemana | null; erro: string | null }

/**
 * Plano da semana para o número de equipes escolhido. Espera a pessoa parar de clicar em − e +
 * antes de pedir à API, e diz quando o plano na tela ainda é o do pedido anterior.
 *
 * Exemplo: `const { plano, carregando, aoMudar } = usePlanoSemana(http)`
 */
export function usePlanoSemana(http: HttpClient): EstadoPlano {
  const [parametros, aoMudar] = useState(PADRAO)
  const [pedido, setPedido] = useState(PADRAO)
  useEffect(() => {
    const espera = window.setTimeout(() => setPedido(parametros), ESPERA_MS)
    return () => window.clearTimeout(espera)
  }, [parametros])

  const buscar = useCallback(
    (cliente: HttpClient): Promise<Resposta> =>
      fetchPlanoSemana(cliente, pedido.equipes, pedido.setoresPorEquipe)
        .then((plano) => ({ pedido, plano, erro: null }))
        .catch((motivo: Error) => ({ pedido, plano: null, erro: motivo.message })),
    [pedido],
  )
  const { dados } = useRecurso(buscar, http)
  const carregando = !dados || !mesmoPedido(dados.pedido, parametros)
  return {
    parametros,
    aoMudar,
    plano: dados?.plano ?? null,
    erro: carregando ? null : (dados?.erro ?? null),
    carregando,
  }
}

function mesmoPedido(a: ParametrosPlano, b: ParametrosPlano): boolean {
  return a.equipes === b.equipes && a.setoresPorEquipe === b.setoresPorEquipe
}
