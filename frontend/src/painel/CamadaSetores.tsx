import type { GeoJSON as CamadaGeoJSON, Layer, Path, PathOptions, Polygon } from 'leaflet'
import type { Feature, Geometry } from 'geojson'
import { type RefObject, useCallback, useEffect, useRef } from 'react'
import { GeoJSON, useMap } from 'react-leaflet'
import type { SetorProps, SetoresCollection } from '../api/types'
import { corPrioridade, type FaixaPrioridade } from './cores'
import { escaparHtml, formatarIndice } from './setor'

type SetorFeature = Feature<Geometry, SetorProps>
type PoligonoSetor = Polygon & { feature?: SetorFeature }

type CamadaSetoresProps = {
  setores: SetoresCollection
  faixas: FaixaPrioridade[]
  selecionado: string | null
  aoSelecionar: (cdSetor: string) => void
}

/**
 * Polígonos dos setores: cor por prioridade, destaque ao passar o mouse e seleção ao clicar.
 * Quando a seleção muda (pelo mapa ou pela lateral), o mapa voa até o setor.
 *
 * Exemplo: `<CamadaSetores setores={setores} faixas={faixas} selecionado={cd} aoSelecionar={setCd} />`
 */
export function CamadaSetores({ setores, faixas, selecionado, aoSelecionar }: CamadaSetoresProps) {
  const mapa = useMap()
  const camada = useRef<CamadaGeoJSON | null>(null)
  const destaque = useRef<Destaque | null>(null)
  // Os handlers do Leaflet são criados uma vez por polígono; os refs entregam a eles o valor atual.
  const selecionadoAtual = useRef(selecionado)
  const aoSelecionarAtual = useRef(aoSelecionar)
  const estilo = useCallback(
    (feature?: SetorFeature) => estiloSetor(faixas, selecionadoAtual.current, feature),
    [faixas],
  )

  useEffect(() => {
    aoSelecionarAtual.current = aoSelecionar
  }, [aoSelecionar])

  useEffect(() => {
    selecionadoAtual.current = selecionado
    camada.current?.setStyle((feature) => estilo(feature as SetorFeature))
    const alvo = encontrarPoligono(camada.current, selecionado)
    if (!alvo) return
    alvo.bringToFront()
    mapa.flyToBounds(alvo.getBounds(), { maxZoom: 15, duration: 0.6, padding: [40, 40] })
  }, [selecionado, estilo, mapa])

  return (
    <GeoJSON
      ref={camada}
      data={setores}
      style={estilo}
      onEachFeature={(feature, layer) =>
        interacaoSetor(feature, layer, { estilo, destaque, aoSelecionar: aoSelecionarAtual })
      }
    />
  )
}

function encontrarPoligono(
  camada: CamadaGeoJSON | null,
  cdSetor: string | null,
): PoligonoSetor | null {
  if (!camada || !cdSetor) return null
  const poligonos = camada.getLayers() as PoligonoSetor[]
  return poligonos.find((poligono) => poligono.feature?.properties.cd_setor === cdSetor) ?? null
}

// Ponto cego (risco alto e quase sem visita) ganha borda tracejada: é o achado que o painel
// precisa mostrar primeiro, mesmo quando a cor sozinha não chama atenção. No fundo escuro, as
// bordas claras se destacam e as escuras só separam os setores vizinhos.
const BORDA_PONTO_CEGO: PathOptions = {
  color: '#F4F7F6',
  weight: 1.5,
  opacity: 0.9,
  dashArray: '4 4',
}
const BORDA_COMUM: PathOptions = { color: '#0B171B', weight: 1, opacity: 0.8, dashArray: undefined }
const BORDA_SELECIONADO: PathOptions = {
  color: '#FFFFFF',
  weight: 4,
  opacity: 1,
  dashArray: undefined,
}
const ESTILO_DESTAQUE: PathOptions = {
  color: '#7FD9C4',
  weight: 2.5,
  opacity: 1,
  dashArray: undefined,
  fillOpacity: 0.9,
}
const OPACIDADE_COMUM = 0.68
const OPACIDADE_SELECIONADO = 0.92

function estiloSetor(
  faixas: FaixaPrioridade[],
  selecionado: string | null,
  feature?: SetorFeature,
): PathOptions {
  const props = feature?.properties
  const fillColor = corPrioridade(props?.prioridade ?? 0, faixas)
  if (props && props.cd_setor === selecionado)
    return { ...BORDA_SELECIONADO, fillColor, fillOpacity: OPACIDADE_SELECIONADO }
  const borda = props?.ponto_cego ? BORDA_PONTO_CEGO : BORDA_COMUM
  return { ...borda, fillColor, fillOpacity: OPACIDADE_COMUM }
}

type Destaque = { caminho: Path; restaurar: () => void }

type Interacao = {
  estilo: (feature?: SetorFeature) => PathOptions
  destaque: RefObject<Destaque | null>
  aoSelecionar: RefObject<(cdSetor: string) => void>
}

function interacaoSetor(feature: SetorFeature, layer: Layer, interacao: Interacao): void {
  const { estilo, destaque, aoSelecionar } = interacao
  layer.bindTooltip(textoTooltip(feature.properties), { sticky: true })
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
  caminho.on('click', () => aoSelecionar.current(feature.properties.cd_setor))
}

// O Leaflet põe o tooltip como HTML: o rótulo vem dos dados e por isso é escapado.
function textoTooltip({ rotulo, prioridade, ranking, ponto_cego }: SetorProps): string {
  const alerta = ponto_cego ? '<br><em>Ponto cego: risco alto e sem vistoria</em>' : ''
  return `<strong>${escaparHtml(rotulo)}</strong><br>Prioridade ${formatarIndice(prioridade)} · ${ranking}º${alerta}<br><small>Clique para ver o detalhe</small>`
}
