import 'leaflet/dist/leaflet.css'
import { useMemo, useState } from 'react'
import { LayersControl, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import type { PontosEstrategicosCollection, SetoresCollection } from '../api/types'
import { CamadaPontos } from './CamadaPontos'
import { CamadaSetores } from './CamadaSetores'
import { calcularFaixas, type FaixaPrioridade } from './cores'
import { CATEGORIAS, categoriasPresentes } from './pontos'

// Tiles padrão do OSM: não exigem chave (a Carto passou a exigir) e a política de uso aceita
// tráfego leve como o da demo, desde que a atribuição apareça no mapa.
const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILES_ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Enquadra a área urbana: os setores rurais (Taquari e zona rural) afastariam o zoom e a cidade
// ficaria pequena no vídeo. Eles continuam no mapa, é só arrastar.
const CENTRO_URBANO: [number, number] = [-21.288, -50.335]
const ZOOM_INICIAL = 14
const NOME_CAMADA_PONTOS = 'Pontos estratégicos'

type MapaSetoresProps = {
  setores: SetoresCollection
  pontos: PontosEstrategicosCollection | null
  selecionado: string | null
  aoSelecionar: (cdSetor: string) => void
}

/**
 * Mapa de Birigui com os setores censitários coloridos pela prioridade e, numa camada que liga
 * e desliga, os pontos estratégicos.
 *
 * Exemplo: `<MapaSetores setores={setores} pontos={pontos} selecionado={cd} aoSelecionar={setCd} />`
 */
export function MapaSetores({ setores, pontos, selecionado, aoSelecionar }: MapaSetoresProps) {
  const [pontosVisiveis, setPontosVisiveis] = useState(true)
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
        {pontos && (
          <LayersControl position="topright" collapsed={false}>
            <LayersControl.Overlay checked name={NOME_CAMADA_PONTOS}>
              <CamadaPontos pontos={pontos} />
            </LayersControl.Overlay>
          </LayersControl>
        )}
        <SeguirCamada nome={NOME_CAMADA_PONTOS} aoMudar={setPontosVisiveis} />
      </MapContainer>
      <div className="mapa__legenda">
        <LegendaPrioridade faixas={faixas} />
        {pontos && pontosVisiveis && <LegendaPontos pontos={pontos} />}
      </div>
    </div>
  )
}

// A legenda dos pontos some junto com a camada, para não explicar o que não está no mapa.
function SeguirCamada({ nome, aoMudar }: { nome: string; aoMudar: (visivel: boolean) => void }) {
  useMapEvents({
    overlayadd: (evento) => {
      if (evento.name === nome) aoMudar(true)
    },
    overlayremove: (evento) => {
      if (evento.name === nome) aoMudar(false)
    },
  })
  return null
}

function LegendaPrioridade({ faixas }: { faixas: FaixaPrioridade[] }) {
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

function LegendaPontos({ pontos }: { pontos: PontosEstrategicosCollection }) {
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
