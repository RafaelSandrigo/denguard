import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { alturasBarras } from './alerta'
import { type Ancora, posicionarDica } from './dica'
import './grafico.css'

export type BarraGrafico = {
  chave: string | number
  valor: number | null
  texto: string
  eixo: string[]
  dica: string[]
  tom: 'neutro' | 'atual' | 'chuva' | 'chuva-pico'
  etiqueta?: string
}

type GraficoBarrasProps = {
  barras: BarraGrafico[]
  media: { valor: number; texto: string } | null
  rotulo: string
}

type BarraAtiva = { barra: BarraGrafico; ancora: Ancora }

/**
 * Gráfico de barras dos popups, com a média tracejada e a dica de cada barra. O texto da média
 * fica na legenda acima, para nunca cruzar com a linha nem com os números.
 *
 * Exemplo: `<GraficoBarras barras={barras} media={{ valor: 45, texto: 'média 45 casos' }} rotulo="Casos" />`
 */
export function GraficoBarras({ barras, media, rotulo }: GraficoBarrasProps) {
  const [ativa, setAtiva] = useState<BarraAtiva | null>(null)
  const alturas = alturasBarras([...barras.map(({ valor }) => valor), media?.valor ?? null], 100)
  return (
    <div className="grafico">
      {media && (
        <p className="grafico__media">
          <span aria-hidden="true" /> {media.texto}
        </p>
      )}
      <div
        className="grafico__area"
        role="img"
        aria-label={`${rotulo}: ${barras.map(({ dica }) => dica.join(', ')).join('; ')}`}
        onMouseLeave={() => setAtiva(null)}
      >
        <div className="grafico__barras">
          {media && <span className="grafico__linha" style={{ bottom: `${alturas.at(-1)}%` }} />}
          {barras.map((barra, indice) => (
            <Coluna
              key={barra.chave}
              barra={barra}
              altura={alturas[indice]}
              ordem={indice}
              aoEntrar={(ancora) => setAtiva({ barra, ancora })}
            />
          ))}
        </div>
        {ativa && (
          <Dica ancora={ativa.ancora}>
            {ativa.barra.dica.map((linha) => (
              <span key={linha}>{linha}</span>
            ))}
          </Dica>
        )}
      </div>
      <div className="grafico__eixo" aria-hidden="true">
        {barras.map(({ chave, eixo }) => (
          <span key={chave}>
            {eixo.map((linha) => (
              <span key={linha}>{linha}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
  )
}

type ColunaProps = {
  barra: BarraGrafico
  altura: number
  ordem: number
  aoEntrar: (ancora: Ancora) => void
}

function Coluna({ barra, altura, ordem, aoEntrar }: ColunaProps) {
  const numero = useRef<HTMLSpanElement>(null)
  // offset* e não getBoundingClientRect: não muda com a animação do popup.
  const entrar = ({ currentTarget }: MouseEvent<HTMLDivElement>) => {
    const area = currentTarget.parentElement as HTMLElement
    const esquerda = currentTarget.offsetLeft
    aoEntrar({
      esquerda,
      direita: esquerda + currentTarget.offsetWidth,
      topo: area.offsetTop + (numero.current?.offsetTop ?? 0),
    })
  }
  return (
    <div
      className={`coluna coluna--${barra.tom}`}
      style={{ '--altura': `${altura}%`, '--ordem': ordem } as CSSProperties}
      onMouseEnter={entrar}
    >
      <span className="coluna__barra" />
      <span className="coluna__numero" ref={numero}>
        {barra.etiqueta && <em>{barra.etiqueta}</em>}
        <span>{barra.texto}</span>
      </span>
    </div>
  )
}

// A dica só sabe o próprio tamanho depois de montada; por isso se posiciona antes da pintura.
function Dica({ ancora, children }: { ancora: Ancora; children: ReactNode }) {
  const dica = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const elemento = dica.current
    const area = elemento?.parentElement
    if (!elemento || !area) return
    const { left, top } = posicionarDica(
      ancora,
      { largura: elemento.offsetWidth, altura: elemento.offsetHeight },
      { largura: area.clientWidth, altura: area.clientHeight },
    )
    elemento.style.left = `${left}px`
    elemento.style.top = `${top}px`
  })
  return (
    <div className="grafico__dica" ref={dica}>
      {children}
    </div>
  )
}
