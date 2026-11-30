import type { ReactNode } from 'react'
import type { EstadoRecurso } from './useRecurso'

type CarregandoProps<T> = {
  estado: EstadoRecurso<T>
  nome: string
  children: (dados: T) => ReactNode
}

/**
 * Mostra "Carregando…" ou o erro de um recurso da API e, quando há dados, o conteúdo.
 *
 * Exemplo: `<Carregando estado={alerta} nome="o alerta">{(dados) => <FaixaAlerta alerta={dados} />}</Carregando>`
 */
export function Carregando<T>({ estado, nome, children }: CarregandoProps<T>) {
  if (estado.erro) {
    return (
      <p className="painel__aviso">
        Falha ao carregar {nome}: {estado.erro}
      </p>
    )
  }
  if (!estado.dados) return <p className="painel__aviso">Carregando {nome}…</p>
  return children(estado.dados)
}
