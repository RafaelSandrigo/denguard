import { divIcon, type LeafletKeyboardEvent, type Map as MapaLeaflet, point } from 'leaflet'
import { useEffect } from 'react'
import { MapContainer, Marker, useMapEvents } from 'react-leaflet'
import type { Coordenada } from '../agente/geo'
import { CamadaTiles } from '../mapa/CamadaTiles'
import { prefereMenosMovimento } from '../mapa/movimento'
import { deslocamentoDaSeta } from './setas'

const ZOOM_DA_RUA = 17
const MARCADOR = divIcon({ className: 'marcador-escolha', iconSize: [44, 44] })
const INSTRUCAO =
  'Mapa de Birigui. Toque para marcar o local, use as setas para mover o marcador e + ou - para o zoom.'

type MapaEscolhaProps = {
  centroInicial: Coordenada
  marcado: Coordenada | null
  aoMarcar: (ponto: Coordenada) => void
}

/**
 * Mapa em que um toque (ou clique) põe o marcador no ponto, e outro toque o move.
 *
 * Exemplo: `<MapaEscolha centroInicial={{ lat: -21.295, lon: -50.3343 }} marcado={null} aoMarcar={setMarcado} />`
 */
export function MapaEscolha({ centroInicial, marcado, aoMarcar }: MapaEscolhaProps) {
  return (
    <div className="marcar-local__mapa">
      <MapContainer
        center={[centroInicial.lat, centroInicial.lon]}
        zoom={ZOOM_DA_RUA}
        className="marcar-local__leaflet"
        attributionControl={false}
        // As setas movem o marcador, não o mapa; o teclado do Leaflet fica só com o zoom.
        keyboardPanDelta={0}
      >
        <CamadaTiles />
        <Marcacao marcado={marcado} aoMarcar={aoMarcar} />
        {marcado && (
          <Marker
            position={[marcado.lat, marcado.lon]}
            icon={MARCADOR}
            interactive={false}
            keyboard={false}
          />
        )}
      </MapContainer>
    </div>
  )
}

type MarcacaoProps = Pick<MapaEscolhaProps, 'marcado' | 'aoMarcar'>

function Marcacao({ marcado, aoMarcar }: MarcacaoProps) {
  const mapa = useMapEvents({
    click: ({ latlng }) => aoMarcar({ lat: latlng.lat, lon: latlng.lng }),
    keydown: (evento: LeafletKeyboardEvent) => {
      const { key, shiftKey } = evento.originalEvent
      const passo = deslocamentoDaSeta(key, shiftKey)
      if (!passo) return
      evento.originalEvent.preventDefault()
      aoMarcar(marcadorMovido(mapa, marcado, passo))
    },
  })

  // O mapa é o primeiro controle da tela: o foco entra nele, já pronto para as setas.
  useEffect(() => {
    const caixa = mapa.getContainer()
    caixa.setAttribute('role', 'application')
    caixa.setAttribute('aria-label', INSTRUCAO)
    caixa.focus({ preventScroll: true })
  }, [mapa])

  return null
}

// Sem marcador, a primeira seta o põe no centro do que está na tela.
function marcadorMovido(
  mapa: MapaLeaflet,
  marcado: Coordenada | null,
  [dx, dy]: [number, number],
): Coordenada {
  if (!marcado) {
    const { lat, lng } = mapa.getCenter()
    return { lat, lon: lng }
  }
  const atual = mapa.latLngToContainerPoint([marcado.lat, marcado.lon])
  const { lat, lng } = mapa.containerPointToLatLng(atual.add(point(dx, dy)))
  mapa.panInside([lat, lng], { padding: [40, 40], animate: !prefereMenosMovimento() })
  return { lat, lon: lng }
}
