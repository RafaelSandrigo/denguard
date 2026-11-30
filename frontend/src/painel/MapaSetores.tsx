import 'leaflet/dist/leaflet.css'
import { useMemo } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import type { SetoresCollection } from '../api/types'
import { CamadaSetores } from './CamadaSetores'
import { calcularFaixas, type FaixaPrioridade } from './cores'

// Tiles padrão do OSM: não exigem chave (a Carto passou a exigir) e a política de uso aceita
// tráfego leve como o da demo, desde que a atribuição apareça no mapa.
const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILES_ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Enquadra a área urbana: os setores rurais (Taquari e zona rural) afastariam o zoom e a cidade
// ficaria pequena no vídeo. Eles continuam no mapa, é só arrastar.
const CENTRO_URBANO: [number, number] = [-21.288, -50.335]
const ZOOM_INICIAL = 14

type MapaSetoresProps = {
  setores: SetoresCollection
  selecionado: string | null
  aoSelecionar: (cdSetor: string) => void
}

/**
 * Mapa de Birigui com os setores censitários coloridos pela prioridade.
 *
 * Exemplo: `<MapaSetores setores={setores} selecionado={cd} aoSelecionar={setCd} />`
 */
export function MapaSetores({ setores, selecionado, aoSelecionar }: MapaSetoresProps) {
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
      </MapContainer>
      <LegendaPrioridade faixas={faixas} />
    </div>
  )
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
