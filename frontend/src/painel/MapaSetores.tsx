import 'leaflet/dist/leaflet.css'
import { useState } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import type {
  DenunciasCollection,
  PontosEstrategicosCollection,
  SetoresCollection,
} from '../api/types'
import { CamadaDenuncias } from './CamadaDenuncias'
import { CamadaPontos } from './CamadaPontos'
import { CamadaSetores } from './CamadaSetores'
import type { FaixaPrioridade } from './cores'
import { LegendaDenuncias, LegendaPontos, LegendaPrioridade } from './LegendaMapa'

// Tiles padrão do OSM: não exigem chave (a Carto passou a exigir) e a política de uso aceita
// tráfego leve como o da demo, desde que a atribuição apareça no mapa. O tom escuro vem de um
// filtro CSS em painel.css, sem trocar de provedor.
const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILES_ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Enquadra a área urbana: os setores rurais (Taquari e zona rural) afastariam o zoom e a cidade
// ficaria pequena no vídeo. Eles continuam no mapa, é só arrastar.
const CENTRO_URBANO: [number, number] = [-21.288, -50.335]
const ZOOM_INICIAL = 14

type MapaSetoresProps = {
  setores: SetoresCollection
  faixas: FaixaPrioridade[]
  pontos: PontosEstrategicosCollection | null
  denuncias: DenunciasCollection | null
  selecionado: string | null
  aoSelecionar: (cdSetor: string) => void
}

/**
 * Mapa de Birigui com os setores censitários coloridos pela prioridade e, em camadas que ligam
 * e desligam, os pontos estratégicos e as denúncias pendentes.
 *
 * Exemplo: `<MapaSetores setores={s} faixas={f} pontos={p} denuncias={d} selecionado={cd} aoSelecionar={setCd} />`
 */
export function MapaSetores(props: MapaSetoresProps) {
  const { setores, faixas, pontos, denuncias, selecionado, aoSelecionar } = props
  const [verPontos, setVerPontos] = useState(true)
  const [verDenuncias, setVerDenuncias] = useState(true)
  // Cada camada só aparece (e só ganha botão e legenda) depois que os dados dela chegam.
  const pontosVisiveis = verPontos ? pontos : null
  const denunciasVisiveis = verDenuncias ? denuncias : null

  return (
    <section className="mapa" aria-label="Mapa de prioridade dos setores">
      <header className="mapa__topo">
        <h2>Onde agir primeiro</h2>
        <div className="mapa__camadas">
          {pontos && (
            <BotaoCamada ligada={verPontos} aoAlternar={() => setVerPontos(!verPontos)}>
              Pontos estratégicos
            </BotaoCamada>
          )}
          {denuncias && (
            <BotaoCamada ligada={verDenuncias} aoAlternar={() => setVerDenuncias(!verDenuncias)}>
              Denúncias pendentes
            </BotaoCamada>
          )}
        </div>
      </header>
      <div className="mapa__area">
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
          {pontosVisiveis && <CamadaPontos pontos={pontosVisiveis} />}
          {denunciasVisiveis && <CamadaDenuncias denuncias={denunciasVisiveis} />}
        </MapContainer>
        {/* A legenda de cada camada some junto com ela, para não explicar o que não está no mapa. */}
        <div className="mapa__legenda">
          <LegendaPrioridade faixas={faixas} />
          {pontosVisiveis && <LegendaPontos pontos={pontosVisiveis} />}
          {denunciasVisiveis && <LegendaDenuncias total={denunciasVisiveis.features.length} />}
        </div>
      </div>
    </section>
  )
}

type BotaoCamadaProps = { ligada: boolean; aoAlternar: () => void; children: string }

// Botão de verdade (com aria-pressed) no lugar do controle de camadas do Leaflet: alvo de
// toque maior, foco visível e leitura correta no leitor de tela.
function BotaoCamada({ ligada, aoAlternar, children }: BotaoCamadaProps) {
  return (
    <button type="button" className="chip" aria-pressed={ligada} onClick={aoAlternar}>
      <span className="chip__marca" aria-hidden="true" />
      {children}
    </button>
  )
}
