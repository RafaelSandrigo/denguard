import type { CSSProperties } from 'react'
import type { Alerta, DiaPrevisao, NivelAlerta } from '../api/types'
import {
  calcularMedia,
  diaMaisChuvoso,
  formatarDiaMes,
  formatarNumero,
  formatarSemana,
  infoNivel,
  infoTendencia,
  serieSemanas,
} from './alerta'
import { CorpoPopup } from './CorpoPopup'
import { GraficoBarras } from './GraficoBarras'
import {
  barrasDeCasos,
  barrasDeChuva,
  fatosDeCasos,
  fatosDeChuva,
  mediaDoGrafico,
} from './graficos'
import { pluralizar } from './setor'
import { ORIENTACAO_POR_NIVEL, textoAlerta, textoCasos, textoChuva } from './textos'
import type { Fechar } from './useSobreposicao'

const NIVEIS: NivelAlerta[] = [1, 2, 3, 4]

type PopupProps = { alerta: Alerta; aoAgir: () => void; fechar: Fechar }

/**
 * Popup do alerta: os quatro níveis do InfoDengue, com o atual em destaque, e o que fazer.
 *
 * Exemplo: `<PopupAlerta alerta={alerta} setoresPrioritarios={16} aoAgir={abrirPrimeiro} fechar={fechar} />`
 */
export function PopupAlerta({
  alerta,
  setoresPrioritarios,
  aoAgir,
  fechar,
}: PopupProps & { setoresPrioritarios: number | null }) {
  const tendencia = infoTendencia(alerta.tendencia)
  const subindo = alerta.tendencia === 'subindo'
  return (
    <CorpoPopup
      origem={`Alerta InfoDengue · ${formatarSemana(alerta.se)} · semana de ${formatarDiaMes(alerta.data_ini_se)}`}
      titulo={`${alerta.municipio} está no nível ${alerta.nivel} de ${NIVEIS.length}`}
      fatos={[
        { valor: formatarNumero(alerta.casos_est), rotulo: 'casos estimados na semana' },
        {
          valor: formatarNumero(alerta.rt, 2),
          rotulo: 'reprodução (Rt)',
          destaque: alerta.rt !== null && alerta.rt > 1,
        },
        {
          valor: `${tendencia.texto.toLowerCase()} ${tendencia.seta}`,
          rotulo: 'tendência',
          destaque: subindo,
        },
      ]}
      explicacao={textoAlerta({ nivel: alerta.nivel, rt: alerta.rt, setoresPrioritarios })}
      acao={{ texto: 'Abrir o setor mais prioritário', aoClicar: aoAgir }}
      fechar={fechar}
    >
      <ol className="niveis">
        {NIVEIS.map((nivel) => (
          <CartaoNivel key={nivel} nivel={nivel} atual={nivel === alerta.nivel} />
        ))}
      </ol>
    </CorpoPopup>
  )
}

function CartaoNivel({ nivel, atual }: { nivel: NivelAlerta; atual: boolean }) {
  const { cor, nome } = infoNivel(nivel)
  return (
    <li
      className={atual ? 'nivel nivel--atual' : 'nivel'}
      style={{ '--nivel': cor } as CSSProperties}
      aria-current={atual || undefined}
    >
      <strong>
        {nivel} · {nome}
      </strong>
      <span>{ORIENTACAO_POR_NIVEL[nivel]}</span>
      {atual && <em>● NÍVEL ATUAL</em>}
    </li>
  )
}

/**
 * Popup dos casos: as últimas semanas do InfoDengue contra a média do período.
 *
 * Exemplo: `<PopupCasos alerta={alerta} aoAgir={verPontosCegos} fechar={fechar} />`
 */
export function PopupCasos({ alerta, aoAgir, fechar }: PopupProps) {
  const semanas = serieSemanas(alerta)
  const casos = semanas.map(({ casos_est }) => casos_est)
  const [atual, pico, rt] = fatosDeCasos(alerta)
  return (
    <CorpoPopup
      origem={`InfoDengue · últimas ${semanas.length} semanas`}
      titulo={`Casos estimados de dengue em ${alerta.municipio}`}
      fatos={[
        { ...atual, destaque: true },
        pico,
        { ...rt, destaque: alerta.rt !== null && alerta.rt > 1 },
      ]}
      explicacao={textoCasos({
        se: alerta.se,
        casos: alerta.casos_est,
        media: calcularMedia(casos),
        semanas: semanas.length,
        rt: alerta.rt,
      })}
      acao={{ texto: 'Ver os pontos cegos agora', aoClicar: aoAgir }}
      fechar={fechar}
    >
      <GraficoBarras
        barras={barrasDeCasos(semanas)}
        media={mediaDoGrafico(casos, 0, 'casos')}
        rotulo="Casos estimados por semana"
      />
    </CorpoPopup>
  )
}

type PopupChuvaProps = PopupProps & { diasNoGrafico: number }

/**
 * Popup da chuva: a previsão dos próximos dias, com o pico, e os dias seguintes em lista.
 *
 * Exemplo: `<PopupChuva alerta={alerta} diasNoGrafico={7} aoAgir={verPlano} fechar={fechar} />`
 */
export function PopupChuva({ alerta, diasNoGrafico, aoAgir, fechar }: PopupChuvaProps) {
  const dias = alerta.previsao.slice(0, diasNoGrafico)
  const chuvas = dias.map(({ precip_mm }) => precip_mm)
  const [total, ...outros] = fatosDeChuva(dias)
  const prazo = dias.length === 1 ? 'próximo dia' : `próximos ${dias.length} dias`
  return (
    <CorpoPopup
      origem={dias.length ? `Open-Meteo · ${prazo}` : 'Open-Meteo'}
      titulo="Chuva prevista e temperatura"
      fatos={[total, ...outros]}
      explicacao={textoChuva(diaMaisChuvoso(dias), dias.length)}
      acao={{ texto: 'Ver o plano da semana', aoClicar: aoAgir }}
      fechar={fechar}
    >
      <GraficoBarras
        barras={barrasDeChuva(dias)}
        media={dias.length > 1 ? mediaDoGrafico(chuvas, 1, 'mm/dia') : null}
        rotulo="Chuva prevista por dia"
      />
      <DiasSeguintes dias={alerta.previsao.slice(diasNoGrafico)} />
    </CorpoPopup>
  )
}

// A API manda mais dias do que o gráfico mostra; um temporal na segunda semana não pode sumir.
function DiasSeguintes({ dias }: { dias: DiaPrevisao[] }) {
  const pico = diaMaisChuvoso(dias)
  if (dias.length === 0) return null
  return (
    <div className="dias-seguintes">
      <h3>Depois, por {pluralizar(dias.length, 'dia', 'dias')} (mm)</h3>
      <ul>
        {dias.map((dia) => (
          <li key={dia.data} className={dia === pico ? 'dias-seguintes__pico' : undefined}>
            <span>{formatarDiaMes(dia.data)}</span>
            <strong>{dia.precip_mm === null ? '–' : formatarNumero(dia.precip_mm, 1)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
