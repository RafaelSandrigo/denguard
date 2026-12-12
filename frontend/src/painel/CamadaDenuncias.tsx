import { divIcon } from 'leaflet'
import { memo } from 'react'
import { LayerGroup, Marker, Tooltip } from 'react-leaflet'
import type { DenunciaProps, DenunciasCollection } from '../api/types'
import { detalheDenuncia } from './denuncias'

const TAMANHO_MARCADOR = 16

// Um ícone só para todas: as denúncias não têm categoria nem situação além de "pendente".
const ICONE_DENUNCIA = divIcon({
  className: 'denuncia',
  html: '!',
  iconSize: [TAMANHO_MARCADOR, TAMANHO_MARCADOR],
})

/**
 * Denúncias pendentes dos moradores sobre os setores: onde a equipe ainda precisa ir conferir.
 *
 * Exemplo: `<CamadaDenuncias denuncias={await fetchDenunciasPendentes(http)} />`
 */
export const CamadaDenuncias = memo(function CamadaDenuncias({
  denuncias,
}: {
  denuncias: DenunciasCollection
}) {
  return (
    <LayerGroup>
      {denuncias.features.map(({ geometry, properties }) => (
        <Marker
          key={properties.id}
          position={[geometry.coordinates[1], geometry.coordinates[0]]}
          icon={ICONE_DENUNCIA}
          keyboard={false}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            <DicaDenuncia denuncia={properties} />
          </Tooltip>
        </Marker>
      ))}
    </LayerGroup>
  )
})

// Em JSX: a descrição é texto livre do morador e o React escapa o conteúdo.
function DicaDenuncia({ denuncia }: { denuncia: DenunciaProps }) {
  return (
    <span className="dica-denuncia">
      <strong>Denúncia de morador</strong>
      <br />
      {denuncia.descricao}
      <br />
      <em>{detalheDenuncia(denuncia)}</em>
    </span>
  )
}
