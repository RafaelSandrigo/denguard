import type { Alerta, DiaPrevisao } from '../api/types'
import {
  diaMaisChuvoso,
  formatarDiaMes,
  formatarNumero,
  formatarSemana,
  infoNivel,
  infoTendencia,
  serieSemanas,
  somarChuva,
} from './alerta'
import { MiniBarras } from './MiniBarras'

// O dia de pico em azul cheio; os outros dias mais apagados, para o pico saltar aos olhos.
const COR_CHUVA = '#8EC5FF'
const COR_CHUVA_SUAVE = 'rgb(142 197 255 / 0.45)'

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
      <CartaoChuva previsao={alerta.previsao} />
    </section>
  )
}

function CartaoNivel({ alerta }: { alerta: Alerta }) {
  const nivel = infoNivel(alerta.nivel)
  return (
    <div className={`faixa__cartao faixa__nivel faixa__nivel--${alerta.nivel}`}>
      <span className="rotulo-maiusculo">Alerta InfoDengue · {formatarSemana(alerta.se)}</span>
      <span className="faixa__linha">
        <strong className="faixa__destaque">Nível {alerta.nivel}</strong>
        <span className="faixa__complemento">
          {nivel.nome} · {nivel.descricao}
        </span>
      </span>
      <span className="faixa__nota">
        {alerta.municipio} · semana de {formatarDiaMes(alerta.data_ini_se)}
      </span>
    </div>
  )
}

function CartaoCasos({ alerta }: { alerta: Alerta }) {
  const tendencia = infoTendencia(alerta.tendencia)
  const historico = serieSemanas(alerta)
  const primeira = historico[0]
  return (
    <div className="faixa__cartao">
      <span className="rotulo-maiusculo">Casos estimados na semana</span>
      <span className="faixa__linha">
        <strong className="faixa__destaque faixa__numero">
          {formatarNumero(alerta.casos_est)}
        </strong>
        <span className={`faixa__tendencia faixa__tendencia--${alerta.tendencia}`}>
          {tendencia.seta} {tendencia.texto}
          {alerta.rt !== null && ` · Rt ${formatarNumero(alerta.rt, 2)}`}
        </span>
      </span>
      <MiniBarras
        valores={historico.map(({ casos_est }) => casos_est)}
        cores={historico.map(({ nivel }) => infoNivel(nivel).cor)}
        rotulo={`Casos estimados nas últimas ${historico.length} semanas, desde ${primeira ? formatarSemana(primeira.se) : ''}`}
      />
      <span className="faixa__eixo">
        <span>{primeira && formatarSemana(primeira.se)}</span>
        <span>{formatarSemana(alerta.se)}</span>
      </span>
    </div>
  )
}

function CartaoChuva({ previsao }: { previsao: DiaPrevisao[] }) {
  const maisChuvoso = diaMaisChuvoso(previsao)
  return (
    <div className="faixa__cartao">
      <span className="rotulo-maiusculo">Chuva prevista · {previsao.length} dias</span>
      <span className="faixa__linha">
        <strong className="faixa__destaque faixa__numero faixa__chuva">
          {formatarNumero(somarChuva(previsao, 7), 1)}
        </strong>
        <span className="faixa__complemento">mm nos próximos 7 dias</span>
      </span>
      <MiniBarras
        valores={previsao.map(({ precip_mm }) => precip_mm)}
        cores={previsao.map((dia) => (dia === maisChuvoso ? COR_CHUVA : COR_CHUVA_SUAVE))}
        rotulo="Chuva prevista por dia, em mm"
      />
      <span className="faixa__eixo">
        <span>{previsao[0] && formatarDiaMes(previsao[0].data)}</span>
        {maisChuvoso && (
          <span>
            pico {formatarNumero(maisChuvoso.precip_mm, 1)} mm em {formatarDiaMes(maisChuvoso.data)}
          </span>
        )}
      </span>
    </div>
  )
}
