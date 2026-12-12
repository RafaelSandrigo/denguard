import { formatarDataHora, formatarSemana } from './alerta'

type TopoProps = { titulo: string; semana: number | null; dataReferencia: string | null }

/**
 * Cabeçalho do painel: a tela atual, a semana epidemiológica e a data dos dados.
 *
 * Exemplo: `<Topo titulo="Visão geral" semana={202646} dataReferencia="2026-11-29T18:00:00Z" />`
 */
export function Topo({ titulo, semana, dataReferencia }: TopoProps) {
  const contexto = [
    semana !== null && formatarSemana(semana),
    dataReferencia !== null && `dados de ${formatarDataHora(dataReferencia)}`,
  ].filter(Boolean)
  return (
    <header className="topo">
      <div>
        <p className="topo__local">Painel da vigilância · Birigui (SP)</p>
        <h1>{titulo}</h1>
      </div>
      <p className="topo__contexto">
        <span>{contexto.join(' · ')}</span>
        <span className="topo__selo">Campo simulado para demonstração</span>
      </p>
    </header>
  )
}
