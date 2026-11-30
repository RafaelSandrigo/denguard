import 'leaflet/dist/leaflet.css'
import { useMemo, useState } from 'react'
import { LayersControl, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import type {
  DenunciasCollection,
  PontosEstrategicosCollection,
  SetoresCollection,
} from '../api/types'
import { CamadaDenuncias } from './CamadaDenuncias'
import { CamadaPontos } from './CamadaPontos'
import { CamadaSetores } from './CamadaSetores'
import { calcularFaixas } from './cores'
import { LegendaDenuncias, LegendaPontos, LegendaPrioridade } from './LegendaMapa'

// Tiles padrão do OSM: não exigem chave (a Carto passou a exigir) e a política de uso aceita
// tráfego leve como o da demo, desde que a atribuição apareça no mapa.
const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILES_ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Enquadra a área urbana: os setores rurais (Taquari e zona rural) afastariam o zoom e a cidade
// ficaria pequena no vídeo. Eles continuam no mapa, é só arrastar.
const CENTRO_URBANO: [number, number] = [-21.288, -50.335]
const ZOOM_INICIAL = 14
const CAMADA_PONTOS = 'Pontos estratégicos'
const CAMADA_DENUNCIAS = 'Denúncias pendentes'

type MapaSetoresProps = {
  setores: SetoresCollection
  pontos: PontosEstrategicosCollection | null
  denuncias: DenunciasCollection | null
  selecionado: string | null
  aoSelecionar: (cdSetor: string) => void
}

/**
 * Mapa de Birigui com os setores censitários coloridos pela prioridade e, em camadas que ligam
 * e desligam, os pontos estratégicos e as denúncias pendentes.
 *
 * Exemplo: `<MapaSetores setores={s} pontos={p} denuncias={d} selecionado={cd} aoSelecionar={setCd} />`
 */
export function MapaSetores(props: MapaSetoresProps) {
  const { setores, pontos, denuncias, selecionado, aoSelecionar } = props
  const [visiveis, setVisiveis] = useState<Record<string, boolean>>({})
  const visivel = (camada: string) => visiveis[camada] ?? true
  const faixas = useMemo(
    () => calcularFaixas(setores.features.map(({ properties }) => properties.prioridade)),
    [setores],
  )

  return (
    <div className="mapa">
      <MapContainer
        center={CENTRO_URBANO}
        zoom={ZOOM_INICIAL}
        zoomSnap={0.25}
        className="mapa__leaflet"
      >
        <TileLayer url={TILES_URL} attribution={TILES_ATRIBUICAO} />
        <CamadaSetores
          setores={setores}
          faixas={faixas}
          selecionado={selecionado}
          aoSelecionar={aoSelecionar}
        />
        <CamadasOpcionais pontos={pontos} denuncias={denuncias} />
        <SeguirCamadas
          aoMudar={(camada, ligada) => setVisiveis((v) => ({ ...v, [camada]: ligada }))}
        />
      </MapContainer>
      <div className="mapa__legenda">
        <LegendaPrioridade faixas={faixas} />
        {pontos && visivel(CAMADA_PONTOS) && <LegendaPontos pontos={pontos} />}
        {denuncias && visivel(CAMADA_DENUNCIAS) && (
          <LegendaDenuncias total={denuncias.features.length} />
        )}
      </div>
    </div>
  )
}

type CamadasOpcionaisProps = Pick<MapaSetoresProps, 'pontos' | 'denuncias'>

// Cada camada entra no controle quando os dados chegam; o mapa não espera por elas.
function CamadasOpcionais({ pontos, denuncias }: CamadasOpcionaisProps) {
  if (!pontos && !denuncias) return null
  return (
    <LayersControl position="topright" collapsed={false}>
      {pontos && (
        <LayersControl.Overlay checked name={CAMADA_PONTOS}>
          <CamadaPontos pontos={pontos} />
        </LayersControl.Overlay>
      )}
      {denuncias && (
        <LayersControl.Overlay checked name={CAMADA_DENUNCIAS}>
          <CamadaDenuncias denuncias={denuncias} />
        </LayersControl.Overlay>
      )}
    </LayersControl>
  )
}

// A legenda de cada camada some junto com ela, para não explicar o que não está no mapa.
function SeguirCamadas({ aoMudar }: { aoMudar: (camada: string, ligada: boolean) => void }) {
  useMapEvents({
    overlayadd: (evento) => aoMudar(evento.name, true),
    overlayremove: (evento) => aoMudar(evento.name, false),
  })
  return null
}
