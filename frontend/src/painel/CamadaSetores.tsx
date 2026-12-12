import type { Feature, Geometry } from 'geojson'
import type { Layer, Path } from 'leaflet'
import { useCallback, useEffect, useRef } from 'react'
import { GeoJSON } from 'react-leaflet'
import type { SetorProps, SetoresCollection } from '../api/types'
import type { FaixaPrioridade } from './cores'
import { ESTILO_DESTAQUE, estiloSetor, type ModoMapa } from './estiloMapa'
import { escaparHtml, formatarIndice } from './setor'

type SetorFeature = Feature<Geometry, SetorProps>
type Poligono = { caminho: Path; setor: SetorProps }

type CamadaSetoresProps = {
  setores: SetoresCollection
  faixas: FaixaPrioridade[]
  modo: ModoMapa
  selecionado: string | null
  emFoco: string | null
  aoSelecionar: (cdSetor: string) => void
  aoPassar: (cdSetor: string | null) => void
}

/**
 * Polígonos dos setores: cor pelo modo do mapa (prioridade, pontos cegos ou equipes), destaque do
 * setor sob o mouse, venha ele do mapa ou de uma lista, e seleção ao clicar.
 *
 * Exemplo: `<CamadaSetores setores={s} faixas={f} modo={{ tipo: 'prioridade' }} selecionado={cd} ... />`
 */
export function CamadaSetores(props: CamadaSetoresProps) {
  const { setores, faixas, modo, selecionado, emFoco } = props
  const poligonos = useRef(new Map<string, Poligono>())
  // Os handlers do Leaflet são criados uma vez por polígono; o ref entrega a eles o valor atual.
  const acoes = useRef(props)
  const estilo = useCallback(
    (setor: SetorProps) => estiloSetor(setor, { modo, faixas, selecionado }),
    [modo, faixas, selecionado],
  )

  useEffect(() => {
    acoes.current = props
  })

  useEffect(() => {
    for (const { caminho, setor } of poligonos.current.values()) caminho.setStyle(estilo(setor))
    if (selecionado) poligonos.current.get(selecionado)?.caminho.bringToFront()
  }, [estilo, selecionado])

  // O bringToFront move o elemento SVG e, com o mouse rápido, o navegador perde o mouseout dele.
  // Por isso o setor anterior é limpo quando o foco muda, e não no mouseout do próprio polígono.
  useEffect(() => {
    const poligono = emFoco ? poligonos.current.get(emFoco) : undefined
    if (!poligono) return
    poligono.caminho.setStyle(ESTILO_DESTAQUE).bringToFront()
    return () => {
      poligono.caminho.setStyle(estilo(poligono.setor)).closeTooltip()
    }
  }, [emFoco, estilo])

  const registrar = (feature: SetorFeature, layer: Layer) => {
    const setor = feature.properties
    poligonos.current.set(setor.cd_setor, { caminho: layer as Path, setor })
    layer.bindTooltip(textoTooltip(setor), { sticky: true })
    layer.on('mouseover', () => acoes.current.aoPassar(setor.cd_setor))
    layer.on('mouseout', () => acoes.current.aoPassar(null))
    layer.on('click', () => acoes.current.aoSelecionar(setor.cd_setor))
  }

  return (
    <GeoJSON
      data={setores}
      style={(feature) => (feature ? estilo(feature.properties as SetorProps) : {})}
      onEachFeature={registrar}
    />
  )
}

// O Leaflet põe o tooltip como HTML: o rótulo vem dos dados e por isso é escapado.
function textoTooltip({ rotulo, prioridade, ranking, ponto_cego }: SetorProps): string {
  const alerta = ponto_cego ? '<br><em>Ponto cego: risco alto e quase sem vistoria</em>' : ''
  return `<strong>${escaparHtml(rotulo)}</strong><br>Prioridade ${formatarIndice(prioridade)} · ${ranking}º no ranking${alerta}<br><small>Clique para ver o detalhe</small>`
}
