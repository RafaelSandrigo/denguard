import type { LatLngBoundsLiteral } from 'leaflet'
import { type ReactNode, useMemo, useState } from 'react'
import { MapContainer } from 'react-leaflet'
import type {
  DenunciasCollection,
  PlanoSemana,
  PontosEstrategicosCollection,
  SetoresCollection,
  SetorProps,
} from '../api/types'
import { CamadaTiles } from '../mapa/CamadaTiles'
import { CamadaDenuncias } from './CamadaDenuncias'
import { CamadaPontos } from './CamadaPontos'
import { CamadaRotas } from './CamadaRotas'
import { CamadaSetores } from './CamadaSetores'
import { CameraMapa } from './CameraMapa'
import { corEquipe, type FaixaPrioridade } from './cores'
import type { ModoMapa } from './estiloMapa'
import { LegendaMapa } from './LegendaMapa'
import './mapaSetores.css'
import { textoStatusMapa } from './textos'

// Enquadra a área urbana: os setores rurais (Taquari e zona rural) afastariam o zoom e a cidade
// ficaria pequena no vídeo. Eles continuam no mapa, é só arrastar.
const LIMITES_DA_CIDADE: LatLngBoundsLiteral = [
  [-21.313, -50.372],
  [-21.263, -50.305],
]

type CamadasVisiveis = { pontos: boolean; denuncias: boolean }

type MapaSetoresProps = {
  setores: SetoresCollection
  faixas: FaixaPrioridade[]
  pontos: PontosEstrategicosCollection | null
  denuncias: DenunciasCollection | null
  // Preenchido só na tela do plano: pinta os setores pela equipe e desenha as rotas.
  plano: PlanoSemana | null
  soCegos: boolean
  selecionado: string | null
  emFoco: SetorProps | null
  // Com um popup por cima, pílulas e legenda saem para não vazar pelo véu.
  coberto: boolean
  aoSelecionar: (cdSetor: string | null) => void
  aoPassar: (cdSetor: string | null) => void
}

/**
 * Mapa de Birigui com os setores censitários coloridos pela prioridade, pelos pontos cegos ou
 * pelas equipes do plano e, em camadas que ligam e desligam, os pontos estratégicos e as denúncias.
 *
 * Exemplo: `<MapaSetores setores={s} faixas={f} pontos={p} denuncias={d} plano={null} ... />`
 */
export function MapaSetores(props: MapaSetoresProps) {
  const { setores, faixas, plano, soCegos, selecionado, emFoco, coberto } = props
  const [visiveis, alternarCamada] = useCamadas(plano !== null)
  const modo = useMemo(() => modoDoMapa(plano, soCegos), [plano, soCegos])
  const pontos = visiveis.pontos ? props.pontos : null
  const denuncias = visiveis.denuncias ? props.denuncias : null

  return (
    <div className={coberto ? 'mapa mapa--coberto' : 'mapa'}>
      <MapContainer
        bounds={LIMITES_DA_CIDADE}
        zoomSnap={0.25}
        attributionControl={false}
        className="mapa__leaflet"
      >
        <CamadaTiles />
        <CamadaSetores
          setores={setores}
          faixas={faixas}
          modo={modo}
          selecionado={selecionado}
          emFoco={emFoco?.cd_setor ?? null}
          aoSelecionar={props.aoSelecionar}
          aoPassar={props.aoPassar}
        />
        {plano && <CamadaRotas plano={plano} setores={setores} />}
        {pontos && <CamadaPontos pontos={pontos} />}
        {denuncias && <CamadaDenuncias denuncias={denuncias} />}
        <CameraMapa setores={setores} selecionado={selecionado} cidade={LIMITES_DA_CIDADE} />
      </MapContainer>
      <div className="mapa__pilulas">
        <Pilula ligada={visiveis.pontos} aoAlternar={() => alternarCamada('pontos')}>
          <b className="pe pe--em-dia" /> Pontos estratégicos
        </Pilula>
        <Pilula ligada={visiveis.denuncias} aoAlternar={() => alternarCamada('denuncias')}>
          <b className="denuncia" /> Denúncias
        </Pilula>
      </div>
      {selecionado && (
        <button
          type="button"
          className="pilula mapa__cidade"
          onClick={() => props.aoSelecionar(null)}
        >
          Ver a cidade toda
        </button>
      )}
      <LegendaMapa faixas={faixas} plano={plano} pontos={pontos} denuncias={denuncias} />
      <p className="mapa__status">
        {textoStatusMapa(emFoco, {
          setores: setores.features.length,
          pontos: props.pontos?.features.length ?? null,
          denuncias: props.denuncias?.features.length ?? null,
        })}
      </p>
    </div>
  )
}

// A escolha é por tela: no plano os pontos estratégicos começam desligados, para as dezenas de
// círculos não esconderem as rotas; na visão geral tudo começa ligado.
function useCamadas(noPlano: boolean) {
  const [geral, setGeral] = useState<CamadasVisiveis>({ pontos: true, denuncias: true })
  const [doPlano, setDoPlano] = useState<CamadasVisiveis>({ pontos: false, denuncias: true })
  const mudar = noPlano ? setDoPlano : setGeral
  const alternar = (camada: keyof CamadasVisiveis) =>
    mudar((atual) => ({ ...atual, [camada]: !atual[camada] }))
  return [noPlano ? doPlano : geral, alternar] as const
}

function modoDoMapa(plano: PlanoSemana | null, soCegos: boolean): ModoMapa {
  if (!plano) return { tipo: soCegos ? 'cegos' : 'prioridade' }
  const corPorSetor = new Map(
    plano.equipes.flatMap(({ equipe, setores }) =>
      setores.map(({ cd_setor }) => [cd_setor, corEquipe(equipe)] as const),
    ),
  )
  return { tipo: 'plano', corPorSetor }
}

type PilulaProps = { ligada: boolean; aoAlternar: () => void; children: ReactNode }

function Pilula({ ligada, aoAlternar, children }: PilulaProps) {
  return (
    <button type="button" className="pilula" aria-pressed={ligada} onClick={aoAlternar}>
      {children}
    </button>
  )
}
