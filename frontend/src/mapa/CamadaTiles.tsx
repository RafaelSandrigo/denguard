import 'leaflet/dist/leaflet.css'
import { AttributionControl, TileLayer } from 'react-leaflet'
import './mapa.css'

// Tiles padrão do OSM: não exigem chave (a Carto passou a exigir) e a política de uso aceita
// tráfego leve como o da demo, desde que a atribuição apareça no mapa.
const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILES_ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

/**
 * Ruas do OpenStreetMap com o crédito discreto que a licença exige, sem a marca do Leaflet.
 * O mapa que a usa é criado com `attributionControl={false}`, para o crédito não sair duas vezes.
 *
 * Exemplo: `<MapContainer attributionControl={false}><CamadaTiles /></MapContainer>`
 */
export function CamadaTiles() {
  return (
    <>
      <TileLayer url={TILES_URL} attribution={TILES_ATRIBUICAO} />
      <AttributionControl position="bottomright" prefix={false} />
    </>
  )
}
