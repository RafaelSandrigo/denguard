import type { PontosEstrategicosCollection } from '../api/types'
import type { FaixaPrioridade } from './cores'
import { CATEGORIAS, categoriasPresentes } from './pontos'
import { pluralizar } from './setor'

/**
 * Faixas de cor da prioridade, da menor para a maior, e o contorno tracejado do ponto cego.
 *
 * Exemplo: `<LegendaPrioridade faixas={calcularFaixas(prioridades)} />`
 */
export function LegendaPrioridade({ faixas }: { faixas: FaixaPrioridade[] }) {
  return (
    <div className="legenda__grupo">
      <span className="rotulo-maiusculo">Prioridade</span>
      <ul className="legenda__escala">
        {faixas.map(({ cor, rotulo }) => (
          <li key={cor}>
            <i style={{ background: cor }} />
            {rotulo}
          </li>
        ))}
      </ul>
      <span className="legenda__item">
        <i className="legenda__ponto-cego" /> ponto cego: risco alto e sem vistoria
      </span>
    </div>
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
    <div className="legenda__grupo">
      <span className="rotulo-maiusculo">Pontos estratégicos</span>
      <span className="legenda__linha">
        <span className="legenda__item">
          <b className="pe pe--em-dia" /> em dia
        </span>
        <span className="legenda__item">
          <b className="pe pe--vencido" /> vencido
        </span>
        <span className="legenda__item">
          <b className="pe pe--em-dia pe--aproximado" /> local aproximado
        </span>
      </span>
      <span className="legenda__categorias">
        {categorias.map((categoria) => (
          <span key={categoria}>
            <b>{CATEGORIAS[categoria].letra}</b> {CATEGORIAS[categoria].nome}
          </span>
        ))}
      </span>
    </div>
  )
}

/**
 * Marcador das denúncias pendentes, com o total no mapa.
 *
 * Exemplo: `<LegendaDenuncias total={denuncias.features.length} />`
 */
export function LegendaDenuncias({ total }: { total: number }) {
  return (
    <span className="legenda__item">
      <b className="denuncia">!</b>
      {pluralizar(total, 'denúncia pendente', 'denúncias pendentes')} de moradores
    </span>
  )
}
