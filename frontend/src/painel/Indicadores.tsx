import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import type { Alerta, DiaPrevisao } from '../api/types'
import {
  DIAS_DE_CHUVA,
  formatarNumero,
  infoNivel,
  infoTendencia,
  serieSemanas,
  somarChuva,
} from './alerta'
import { Carregando } from './Carregando'
import type { Popup } from './estadoPainel'
import { miniBarrasDeChuva } from './graficos'
import { MiniBarras } from './MiniBarras'
import { pluralizar } from './setor'
import type { EstadoRecurso } from './useRecurso'
import './indicadores.css'

const NIVEIS = [1, 2, 3, 4]

type AoAbrir = (popup: Popup, origem: HTMLElement) => void

type IndicadoresProps = {
  alerta: EstadoRecurso<Alerta>
  pontosCegos: number | null
  soCegos: boolean
  aberto: Popup | null
  aoAbrir: AoAbrir
  aoAlternarCegos: () => void
}

/**
 * Os quatro cards do topo: respondem "é hora de agir?" e abrem o detalhe de cada número.
 *
 * Exemplo: `<Indicadores alerta={alerta} pontosCegos={28} soCegos={false} aberto={null} ... />`
 */
export function Indicadores(props: IndicadoresProps) {
  const { alerta, pontosCegos, soCegos, aberto, aoAbrir, aoAlternarCegos } = props
  return (
    <section className="indicadores" aria-label="Indicadores da semana">
      <Carregando estado={alerta} nome="o alerta">
        {(dados) => (
          <>
            <CardAlerta alerta={dados} aberto={aberto === 'alerta'} aoAbrir={aoAbrir} />
            <CardCasos alerta={dados} aberto={aberto === 'casos'} aoAbrir={aoAbrir} />
            <CardChuva previsao={dados.previsao} aberto={aberto === 'chuva'} aoAbrir={aoAbrir} />
          </>
        )}
      </Carregando>
      <button
        type="button"
        className={soCegos ? 'indicador indicador--filtro' : 'indicador'}
        aria-pressed={soCegos}
        onClick={aoAlternarCegos}
      >
        <span className="indicador__rotulo">Onde ninguém olha</span>
        <span className="indicador__linha">
          <strong>{pontosCegos ?? '–'}</strong>
          <span>pontos cegos</span>
        </span>
        <span className="indicador__nota">
          {soCegos
            ? 'Mostrando só eles · clique para ver todos'
            : 'Risco alto e menos de 10% vistoriado'}
        </span>
      </button>
    </section>
  )
}

type CardProps = {
  popup: Popup
  rotulo: string
  aberto: boolean
  aoAbrir: AoAbrir
  classe?: string
  estilo?: CSSProperties
  children: ReactNode
}

function Card({ popup, rotulo, aberto, aoAbrir, classe = '', estilo, children }: CardProps) {
  const abrir = (evento: MouseEvent<HTMLButtonElement>) => aoAbrir(popup, evento.currentTarget)
  return (
    <button
      type="button"
      className={`indicador ${classe} ${aberto ? 'indicador--aberto' : ''}`}
      style={estilo}
      aria-haspopup="dialog"
      aria-expanded={aberto}
      onClick={abrir}
    >
      <span className="indicador__rotulo">{rotulo}</span>
      {children}
    </button>
  )
}

function CardAlerta({ alerta, ...card }: { alerta: Alerta; aberto: boolean; aoAbrir: AoAbrir }) {
  const nivel = infoNivel(alerta.nivel)
  return (
    <Card
      {...card}
      popup="alerta"
      rotulo="Alerta InfoDengue"
      classe="indicador--nivel"
      estilo={{ '--nivel': nivel.cor } as CSSProperties}
    >
      <strong className="indicador__nivel">
        Nível {alerta.nivel} · {nivel.nome}
      </strong>
      <span className="regua" aria-hidden="true">
        {NIVEIS.map((numero) => (
          <span key={numero} className={numero <= alerta.nivel ? 'regua__cheia' : undefined} />
        ))}
      </span>
      <span className="indicador__nota">{nivel.descricao} · ver níveis</span>
    </Card>
  )
}

function CardCasos({ alerta, ...card }: { alerta: Alerta; aberto: boolean; aoAbrir: AoAbrir }) {
  const tendencia = infoTendencia(alerta.tendencia)
  const semanas = serieSemanas(alerta)
  return (
    <Card {...card} popup="casos" rotulo="Casos estimados na semana">
      <span className="indicador__linha">
        <strong>{formatarNumero(alerta.casos_est)}</strong>
        <span className={`tendencia tendencia--${alerta.tendencia}`}>
          {tendencia.seta} {tendencia.texto.toLowerCase()}
          {alerta.rt !== null && ` · Rt ${formatarNumero(alerta.rt, 2)}`}
        </span>
      </span>
      <MiniBarras
        rotulo={`Casos estimados nas últimas ${semanas.length} semanas`}
        barras={semanas.map(({ se, casos_est }) => ({
          valor: casos_est,
          cor: se === alerta.se ? 'var(--hot)' : 'var(--bar)',
        }))}
      />
    </Card>
  )
}

type CardChuvaProps = { previsao: DiaPrevisao[]; aberto: boolean; aoAbrir: AoAbrir }

function CardChuva({ previsao, ...card }: CardChuvaProps) {
  const dias = previsao.slice(0, DIAS_DE_CHUVA)
  const prazo = pluralizar(dias.length, 'dia', 'dias')
  return (
    <Card {...card} popup="chuva" rotulo={`Chuva prevista · ${prazo}`}>
      <span className="indicador__linha">
        <strong>{dias.length ? formatarNumero(somarChuva(dias, dias.length), 1) : '–'}</strong>
        <span>mm</span>
      </span>
      <MiniBarras
        rotulo="Chuva prevista por dia, em mm"
        barras={miniBarrasDeChuva(dias)}
        alturaMinima={0}
      />
    </Card>
  )
}
