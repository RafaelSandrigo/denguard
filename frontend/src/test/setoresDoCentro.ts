import type { SetoresCollection } from '../api/types'
import { umSetor } from './setores'

/**
 * Um único setor quadrado em volta do centro de Birigui, para os testes de dentro e fora.
 *
 * Exemplo: `dentroDeBirigui(SETORES_DO_CENTRO, { lat: -21.295, lon: -50.334 })`
 */
export const SETORES_DO_CENTRO: SetoresCollection = {
  type: 'FeatureCollection',
  data_referencia: '2026-11-29T18:00:00Z',
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-50.35, -21.3],
            [-50.33, -21.3],
            [-50.33, -21.28],
            [-50.35, -21.28],
            [-50.35, -21.3],
          ],
        ],
      },
      properties: umSetor(),
    },
  ],
}
