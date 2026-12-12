import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CartaoVizinhanca } from '../agente/CartaoVizinhanca'
import { pontosProximos } from '../agente/geo'
import type { PontosEstrategicosCollection } from '../api/types'
import { SETORES_DO_CENTRO } from '../test/setoresDoCentro'
import { resolverLocal } from './resolverLocal'

type PontoFeature = PontosEstrategicosCollection['features'][number]

const ponto = (id: number, lon: number): PontoFeature => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [lon, -21.29] },
  properties: { id, nome: `exemplo ${id}` } as PontoFeature['properties'],
})

describe('agente com o local marcado à mão', () => {
  it('lista os pontos estratégicos a até 200 m do ponto escolhido, não do GPS', () => {
    const { local } = resolverLocal({
      gps: { lat: -23.55, lon: -46.63, precisao_m: 5 },
      buscando: false,
      manual: { lat: -21.29, lon: -50.34 },
      aberta: false,
      setores: SETORES_DO_CENTRO,
    })
    const pontos: PontosEstrategicosCollection = {
      type: 'FeatureCollection',
      features: [ponto(1, -50.3385), ponto(2, -50.3395), ponto(3, -50.33)],
    }
    const proximos = pontosProximos(pontos, local!)

    expect(proximos.map(({ id }) => id)).toEqual([2, 1])
    const html = renderToStaticMarkup(
      <CartaoVizinhanca erro={null} buscando={false} setor={null} proximos={proximos} />,
    )
    expect(html).toContain('pontos estratégicos a menos de 200 m')
    expect(html).toContain('<dd>2</dd>')
    expect(html).not.toContain('Atualizar localização')
  })
})
