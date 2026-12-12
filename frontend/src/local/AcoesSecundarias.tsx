import type { Motivo } from './resolverLocal'

export type AcoesSecundariasProps = {
  motivo: Motivo
  // Detalhe do que houve com o GPS, quando ele falhou.
  erro: string | null
  tentandoGps: boolean
  aoTentarGps: () => void
  // Só existe quando já há um local para o qual voltar.
  aoVoltar?: () => void
}

/**
 * Saídas discretas da escolha no mapa: por que ela abriu, tentar o GPS e voltar.
 *
 * Exemplo: `<AcoesSecundarias motivo="gps" erro={erro} tentandoGps={false} aoTentarGps={tentarGps} />`
 */
export function AcoesSecundarias(props: AcoesSecundariasProps) {
  const { motivo, erro, tentandoGps, aoTentarGps, aoVoltar } = props
  const situacao = motivo === 'fora' ? 'O GPS indica que você está fora de Birigui.' : erro
  return (
    <div className="marcar-local__secundarias">
      {situacao && <p>{situacao}</p>}
      <button type="button" onClick={aoTentarGps} disabled={tentandoGps}>
        {tentandoGps ? 'Tentando o GPS…' : 'Tentar o GPS de novo'}
      </button>
      {aoVoltar && (
        <button type="button" onClick={aoVoltar}>
          Voltar sem alterar
        </button>
      )}
    </div>
  )
}
