import type { Position } from 'geojson'
import { describe, expect, it } from 'vitest'
import { centroDoSetor } from './geometria'

const quadrado = (lon: number, lat: number, lado: number): Position[] => [
  [lon, lat],
  [lon + lado, lat],
  [lon + lado, lat + lado],
  [lon, lat + lado],
  [lon, lat],
]

describe('centroDoSetor', () => {
  it('devolve [lat, lon] do centro do polígono', () => {
    const [lat, lon] = centroDoSetor({ type: 'Polygon', coordinates: [quadrado(-50, -21, 2)] })
    expect(lat).toBeCloseTo(-20)
    expect(lon).toBeCloseTo(-49)
  })

  it('em várias partes, usa a maior', () => {
    const [lat, lon] = centroDoSetor({
      type: 'MultiPolygon',
      coordinates: [[quadrado(0, 0, 1)], [quadrado(10, 10, 4)]],
    })
    expect(lat).toBeCloseTo(12)
    expect(lon).toBeCloseTo(12)
  })

  it('recusa geometria que não é de setor', () => {
    expect(() => centroDoSetor({ type: 'Point', coordinates: [0, 0] })).toThrow('geometria Point')
  })
})
