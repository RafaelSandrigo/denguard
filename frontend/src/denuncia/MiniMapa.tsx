import { divIcon } from 'leaflet'
import { MapContainer, Marker } from 'react-leaflet'
import type { Coordenada } from '../agente/geo'
import { CamadaTiles } from '../mapa/CamadaTiles'

const ZOOM_DA_RUA = 17
const AQUI = divIcon({ className: 'aqui', iconSize: [18, 18] })

/**
 * Mapinha parado com o ponto onde o celular está, para o morador conferir o local antes de
 * enviar. Sem arrastar nem zoom: no celular ele prenderia a rolagem da página.
 *
 * Exemplo: `<MiniMapa posicao={{ lat: -21.29, lon: -50.34 }} />`
 */
export function MiniMapa({ posicao }: { posicao: Coordenada }) {
  const centro: [number, number] = [posicao.lat, posicao.lon]
  return (
    <div className="mini-mapa" role="img" aria-label="Mapa com a sua localização">
      <MapContainer
        // O Leaflet só lê o centro na criação; a chave recria o mapa na localização nova.
        key={centro.join()}
        center={centro}
        zoom={ZOOM_DA_RUA}
        className="mini-mapa__leaflet"
        attributionControl={false}
        zoomControl={false}
        dragging={false}
        touchZoom={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        boxZoom={false}
        keyboard={false}
      >
        <CamadaTiles />
        <Marker position={centro} icon={AQUI} interactive={false} keyboard={false} />
      </MapContainer>
    </div>
  )
}
