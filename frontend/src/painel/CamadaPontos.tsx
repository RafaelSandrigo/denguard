import { divIcon } from 'leaflet'
import { memo, useMemo } from 'react'
import { LayerGroup, Marker, Tooltip } from 'react-leaflet'
import type { PontoEstrategicoProps, PontosEstrategicosCollection } from '../api/types'
import { avisoPrecisao, CATEGORIAS, classeMarcador, situacaoPonto } from './pontos'

const TAMANHO_MARCADOR = 18

/**
 * Pontos estratégicos (borracharias, desmanches...) sobre os setores: letra da categoria,
 * vermelho se vencido e contorno tracejado quando o local é aproximado. Com memo: o mapa é
 * redesenhado a cada movimento do mouse entre setores, e são dezenas de marcadores.
 *
 * Exemplo: `<CamadaPontos pontos={await fetchPontosEstrategicos(http)} />`
 */
export const CamadaPontos = memo(function CamadaPontos({
  pontos,
}: {
  pontos: PontosEstrategicosCollection
}) {
  // Um ícone por ponto, recriado só quando os dados mudam: o Leaflet recria o DOM a cada ícone novo.
  const marcadores = useMemo(
    () =>
      pontos.features.map(({ geometry, properties }) => ({
        ponto: properties,
        posicao: [geometry.coordinates[1], geometry.coordinates[0]] as [number, number],
        icone: divIcon({
          className: classeMarcador(properties),
          html: CATEGORIAS[properties.categoria].letra,
          iconSize: [TAMANHO_MARCADOR, TAMANHO_MARCADOR],
        }),
      })),
    [pontos],
  )

  return (
    <LayerGroup>
      {marcadores.map(({ ponto, posicao, icone }) => (
        <Marker key={ponto.id} position={posicao} icon={icone} keyboard={false}>
          <Tooltip direction="top" offset={[0, -8]}>
            <DicaPonto ponto={ponto} />
          </Tooltip>
        </Marker>
      ))}
    </LayerGroup>
  )
})

// Conteúdo em JSX (não em HTML montado à mão): o nome vem do CNPJ e o React já escapa o texto.
function DicaPonto({ ponto }: { ponto: PontoEstrategicoProps }) {
  const aviso = avisoPrecisao(ponto)
  return (
    <>
      <strong>{ponto.nome}</strong>
      <br />
      {CATEGORIAS[ponto.categoria].nome} · {situacaoPonto(ponto)}
      {aviso && (
        <>
          <br />
          <em>{aviso}</em>
        </>
      )}
    </>
  )
}
