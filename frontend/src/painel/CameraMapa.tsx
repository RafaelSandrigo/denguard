import { divIcon, geoJSON, type LatLngBoundsLiteral } from 'leaflet'
import { useEffect, useMemo, useRef } from 'react'
import { Marker, useMap } from 'react-leaflet'
import type { SetoresCollection } from '../api/types'
import { prefereMenosMovimento } from '../mapa/movimento'
import { centroDoSetor } from './geometria'

const DURACAO_VOO_S = 0.8
const ANEL = divIcon({ className: 'anel', iconSize: [36, 36] })

type CameraMapaProps = {
  setores: SetoresCollection
  selecionado: string | null
  cidade: LatLngBoundsLiteral
}

/**
 * Leva o mapa até o setor escolhido, com um anel pulsando no centro dele, e de volta à cidade
 * quando a seleção sai, seja ela feita no mapa, numa lista ou num popup.
 *
 * Exemplo: `<CameraMapa setores={setores} selecionado={cd} cidade={LIMITES_DA_CIDADE} />`
 */
export function CameraMapa({ setores, selecionado, cidade }: CameraMapaProps) {
  const mapa = useMap()
  const anterior = useRef(selecionado)
  const alvo = useMemo(
    () => setores.features.find(({ properties }) => properties.cd_setor === selecionado) ?? null,
    [setores, selecionado],
  )

  useEffect(() => {
    // Na abertura o mapa já nasce enquadrado na cidade.
    if (anterior.current === selecionado) return
    anterior.current = selecionado
    const limites = alvo ? geoJSON(alvo).getBounds() : cidade
    const margem: [number, number] = alvo ? [60, 60] : [0, 0]
    const opcoes = { maxZoom: 15, padding: margem }
    if (prefereMenosMovimento()) mapa.fitBounds(limites, { ...opcoes, animate: false })
    else mapa.flyToBounds(limites, { ...opcoes, duration: DURACAO_VOO_S })
  }, [alvo, selecionado, cidade, mapa])

  if (!alvo) return null
  return (
    <Marker
      position={centroDoSetor(alvo.geometry)}
      icon={ANEL}
      interactive={false}
      keyboard={false}
    />
  )
}
