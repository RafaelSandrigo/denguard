import type { Alerta, DiaPrevisao } from '../api/types'
import { formatarDiaMes, formatarSemana, infoNivel, infoTendencia, somarChuva } from './alerta'
import { MiniBarras } from './MiniBarras'

const COR_CHUVA = '#3a7bd5'
const numero = (valor: number, casas = 0) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })

/**
 * Faixa do topo do painel: responde "é hora de agir?" com o alerta do InfoDengue e a chuva prevista.
 *
 * Exemplo: `<FaixaAlerta alerta={await fetchAlerta(http)} />`
 */
export function FaixaAlerta({ alerta }: { alerta: Alerta }) {
  return (
    <section className="faixa" aria-label="Alerta de dengue">
      <CartaoNivel alerta={alerta} />
      <CartaoCasos alerta={alerta} />
      <CartaoHistorico alerta={alerta} />
      <CartaoChuva previsao={alerta.previsao} />
    </section>
  )
}

function CartaoNivel({ alerta }: { alerta: Alerta }) {
  const nivel = infoNivel(alerta.nivel)
  return (
    <div className="faixa__nivel" style={{ background: nivel.cor, color: nivel.texto }}>
      <span className="faixa__rotulo">Alerta de dengue · {alerta.municipio}</span>
      <strong className="faixa__destaque">
        Nível {alerta.nivel} · {nivel.nome}
      </strong>
      <span>{nivel.descricao}</span>
      <span className="faixa__rotulo">
        {formatarSemana(alerta.se)} · semana de {formatarDiaMes(alerta.data_ini_se)}
      </span>
    </div>
  )
}

function CartaoCasos({ alerta }: { alerta: Alerta }) {
  const tendencia = infoTendencia(alerta.tendencia)
  return (
    <div className="faixa__cartao">
      <span className="faixa__rotulo">Casos estimados na semana</span>
      <strong className="faixa__destaque">{numero(alerta.casos_est)}</strong>
      <span className={`faixa__tendencia faixa__tendencia--${alerta.tendencia}`}>
        {tendencia.seta} {tendencia.texto} · Rt {numero(alerta.rt, 2)}
      </span>
    </div>
  )
}

function CartaoHistorico({ alerta }: { alerta: Alerta }) {
  const { historico } = alerta
  const primeira = historico[0]
  return (
    <div className="faixa__cartao">
      <span className="faixa__rotulo">Casos estimados · últimas {historico.length} semanas</span>
      <MiniBarras
        valores={historico.map(({ casos_est }) => casos_est)}
        cores={historico.map(({ nivel }) => infoNivel(nivel).cor)}
        rotulo={`Casos estimados por semana desde ${primeira ? formatarSemana(primeira.se) : ''}`}
      />
      <span className="faixa__eixo">
        <span>{primeira && formatarSemana(primeira.se)}</span>
        <span>{formatarSemana(alerta.se)}</span>
      </span>
    </div>
  )
}

function CartaoChuva({ previsao }: { previsao: DiaPrevisao[] }) {
  const maisChuvoso = previsao.reduce<DiaPrevisao | null>(
    (maior, dia) => (!maior || dia.precip_mm > maior.precip_mm ? dia : maior),
    null,
  )
  return (
    <div className="faixa__cartao">
      <span className="faixa__rotulo">Chuva prevista · próximos {previsao.length} dias</span>
      <MiniBarras
        valores={previsao.map(({ precip_mm }) => precip_mm)}
        cores={[COR_CHUVA]}
        rotulo="Chuva prevista por dia, em mm"
      />
      <span className="faixa__eixo">
        <span>{numero(somarChuva(previsao, 7), 1)} mm nos próximos 7 dias</span>
        {maisChuvoso && (
          <span>
            pico {numero(maisChuvoso.precip_mm, 1)} mm em {formatarDiaMes(maisChuvoso.data)}
          </span>
        )}
      </span>
    </div>
  )
}
