import type { CSSProperties } from 'react'
import type { BarraResumo, Resumo } from './resumo'

type BlocoResumoProps = { resumo: Resumo; emDuasColunas?: boolean }

/**
 * Resumo no fim da coluna: três números e um gráfico de barras da tela atual.
 *
 * Exemplo: `<BlocoResumo resumo={resumoGeral(setores)} />`
 */
export function BlocoResumo({ resumo, emDuasColunas = false }: BlocoResumoProps) {
  const maior = Math.max(...resumo.barras.map(({ quantidade }) => quantidade), 1)
  return (
    <section className="resumo" aria-label={resumo.titulo ?? 'Resumo'}>
      {resumo.titulo && <h3>{resumo.titulo}</h3>}
      <dl className="resumo__fatos">
        {resumo.fatos.map(({ valor, rotulo }) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      {resumo.barras.length > 0 && <h3>{resumo.tituloBarras}</h3>}
      <ul className={emDuasColunas ? 'resumo__barras resumo__barras--duas' : 'resumo__barras'}>
        {resumo.barras.map((barra, indice) => (
          <Barra key={barra.chave} barra={barra} maior={maior} ordem={indice} />
        ))}
      </ul>
    </section>
  )
}

type BarraProps = { barra: BarraResumo; maior: number; ordem: number }

function Barra({ barra, maior, ordem }: BarraProps) {
  const { rotulo, quantidade, cor } = barra
  return (
    <li>
      <span className="resumo__nome" title={rotulo}>
        {rotulo}
      </span>
      <span className="resumo__trilho">
        <span
          style={
            {
              width: `${(quantidade / maior) * 100}%`,
              background: cor,
              '--ordem': ordem,
            } as CSSProperties
          }
        />
      </span>
      <span className="resumo__quantidade">{quantidade.toLocaleString('pt-BR')}</span>
    </li>
  )
}
