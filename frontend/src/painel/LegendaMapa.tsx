import type { PontosEstrategicosCollection } from '../api/types'
import type { FaixaPrioridade } from './cores'
import { CATEGORIAS, categoriasPresentes } from './pontos'
import { pluralizar } from './setor'

/**
 * Faixas de cor da prioridade e o contorno tracejado do ponto cego.
 *
 * Exemplo: `<LegendaPrioridade faixas={calcularFaixas(prioridades)} />`
 */
export function LegendaPrioridade({ faixas }: { faixas: FaixaPrioridade[] }) {
  return (
    <>
      <strong>Prioridade</strong>
      {[...faixas].reverse().map(({ cor, rotulo }) => (
        <span key={cor}>
          <i style={{ background: cor }} /> {rotulo}
        </span>
      ))}
      <span>
        <i className="mapa__legenda-ponto-cego" /> ponto cego
      </span>
    </>
  )
}

/**
 * Situação dos pontos estratégicos e as letras das categorias que aparecem no mapa.
 *
 * Exemplo: `<LegendaPontos pontos={pontos} />`
 */
export function LegendaPontos({ pontos }: { pontos: PontosEstrategicosCollection }) {
  const categorias = categoriasPresentes(pontos.features.map(({ properties }) => properties))
  return (
    <>
      <strong className="mapa__legenda-titulo">Pontos estratégicos</strong>
      <span className="mapa__legenda-situacoes">
        <span>
          <b className="pe pe--em-dia" /> em dia
        </span>
        <span>
          <b className="pe pe--vencido" /> vencido
        </span>
        <span>
          <b className="pe pe--em-dia pe--aproximado" /> local aproximado
        </span>
      </span>
      <span className="mapa__legenda-categorias">
        {categorias.map((categoria) => (
          <span key={categoria}>
            <b>{CATEGORIAS[categoria].letra}</b> {CATEGORIAS[categoria].nome}
          </span>
        ))}
      </span>
    </>
  )
}

/**
 * Marcador das denúncias pendentes, com o total no mapa.
 *
 * Exemplo: `<LegendaDenuncias total={denuncias.features.length} />`
 */
export function LegendaDenuncias({ total }: { total: number }) {
  return (
    <span className="mapa__legenda-situacoes mapa__legenda-titulo">
      <span>
        <b className="denuncia">!</b>{' '}
        {pluralizar(total, 'denúncia pendente', 'denúncias pendentes')} de moradores
      </span>
    </span>
  )
}
