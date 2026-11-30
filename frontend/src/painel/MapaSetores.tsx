import type { Layer, Path, PathOptions } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Feature, Geometry } from 'geojson'
import { type RefObject, useMemo, useRef } from 'react'
import { GeoJSON, MapContainer, TileLayer } from 'react-leaflet'
import type { SetorProps, SetoresCollection } from '../api/types'
import { calcularFaixas, corPrioridade, type FaixaPrioridade } from './cores'

// Tiles padrão do OSM: não exigem chave (a Carto passou a exigir) e a política de uso aceita
// tráfego leve como o da demo, desde que a atribuição apareça no mapa.
const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILES_ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Enquadra a área urbana: os setores rurais (Taquari e zona rural) afastariam o zoom e a cidade
// ficaria pequena no vídeo. Eles continuam no mapa, é só arrastar.
const CENTRO_URBANO: [number, number] = [-21.288, -50.335]
const ZOOM_INICIAL = 14

type SetorFeature = Feature<Geometry, SetorProps>
type MapaSetoresProps = { setores: SetoresCollection }

/**
 * Mapa de Birigui com os setores censitários coloridos pela prioridade.
 *
 * Exemplo: `<MapaSetores setores={await fetchSetores(http)} />`
 */
export function MapaSetores({ setores }: MapaSetoresProps) {
  const faixas = useMemo(
    () => calcularFaixas(setores.features.map(({ properties }) => properties.prioridade)),
    [setores],
  )
  const estilo = (feature?: SetorFeature) => estiloSetor(faixas, feature)
  const destaque = useRef<Destaque | null>(null)

  return (
    <div className="mapa">
      <MapContainer
        center={CENTRO_URBANO}
        zoom={ZOOM_INICIAL}
        zoomSnap={0.25}
        className="mapa__leaflet"
      >
        <TileLayer url={TILES_URL} attribution={TILES_ATRIBUICAO} />
        <GeoJSON
          data={setores}
          style={estilo}
          onEachFeature={(feature, layer) => interacaoSetor(feature, layer, estilo, destaque)}
        />
      </MapContainer>
      <LegendaPrioridade faixas={faixas} />
    </div>
  )
}

// Ponto cego (risco alto e quase sem visita) ganha borda tracejada: é o achado que o painel
// precisa mostrar primeiro, mesmo quando a cor sozinha não chama atenção.
const BORDA_PONTO_CEGO: PathOptions = { color: '#1f2328', weight: 2, dashArray: '5 4' }
const BORDA_COMUM: PathOptions = { color: '#fff', weight: 1, dashArray: undefined }
const ESTILO_DESTAQUE: PathOptions = {
  color: '#1f2328',
  weight: 3,
  dashArray: undefined,
  fillOpacity: 0.75,
}

function estiloSetor(faixas: FaixaPrioridade[], feature?: SetorFeature): PathOptions {
  const props = feature?.properties
  const fillColor = corPrioridade(props?.prioridade ?? 0, faixas)
  const borda = props?.ponto_cego ? BORDA_PONTO_CEGO : BORDA_COMUM
  return { ...borda, fillColor, fillOpacity: 0.6 }
}

type Destaque = { caminho: Path; restaurar: () => void }

function interacaoSetor(
  feature: SetorFeature,
  layer: Layer,
  estilo: (feature?: SetorFeature) => PathOptions,
  destaque: RefObject<Destaque | null>,
): void {
  const { rotulo, prioridade, ranking, ponto_cego } = feature.properties
  const alerta = ponto_cego ? '<br><em>Ponto cego: risco alto e sem vistoria</em>' : ''
  layer.bindTooltip(
    `<strong>${rotulo}</strong><br>Prioridade ${prioridade.toFixed(2)} · ${ranking}º${alerta}`,
    { sticky: true },
  )
  const caminho = layer as Path
  const restaurar = () => caminho.setStyle(estilo(feature)).closeTooltip()
  // O bringToFront move o elemento SVG e, com o mouse rápido, o navegador perde o mouseout
  // dele. Por isso o setor anterior é limpo aqui, ao entrar no próximo, e não só no mouseout.
  caminho.on('mouseover', () => {
    if (destaque.current?.caminho !== caminho) destaque.current?.restaurar()
    destaque.current = { caminho, restaurar }
    caminho.setStyle(ESTILO_DESTAQUE).bringToFront()
  })
  caminho.on('mouseout', () => {
    restaurar()
    if (destaque.current?.caminho === caminho) destaque.current = null
  })
}

function LegendaPrioridade({ faixas }: { faixas: FaixaPrioridade[] }) {
  return (
    <div className="mapa__legenda">
      <strong>Prioridade</strong>
      {[...faixas].reverse().map(({ cor, rotulo }) => (
        <span key={cor}>
          <i style={{ background: cor }} /> {rotulo}
        </span>
      ))}
      <span>
        <i className="mapa__legenda-ponto-cego" /> ponto cego
      </span>
    </div>
  )
}
