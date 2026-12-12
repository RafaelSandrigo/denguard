import type { Geometry, Position } from 'geojson'

/**
 * Centro de área do setor, como [lat, lon] do Leaflet: onde entram o anel da seleção e as paradas
 * da rota. Em setor de várias partes vale a maior, para o ponto não cair entre elas.
 *
 * Exemplo: `centroDoSetor(feature.geometry)` devolve `[-21.29, -50.33]`
 */
export function centroDoSetor(geometria: Geometry): [number, number] {
  const aneis = aneisExternos(geometria)
  if (aneis.length === 0) {
    throw new TypeError(`geometria ${geometria.type}; esperado Polygon ou MultiPolygon`)
  }
  const partes = aneis.map(centroide)
  const maior = partes.reduce((a, b) => (Math.abs(b.area) > Math.abs(a.area) ? b : a))
  return [maior.lat, maior.lon]
}

function aneisExternos(geometria: Geometry): Position[][] {
  if (geometria.type === 'Polygon') return [geometria.coordinates[0]]
  if (geometria.type === 'MultiPolygon') return geometria.coordinates.map(([externo]) => externo)
  return []
}

// Fórmula do cadarço, com as coordenadas relativas ao primeiro vértice: os setores têm poucos
// metros de lado e, em graus absolutos, a subtração perderia precisão.
function centroide(anel: Position[]): { lon: number; lat: number; area: number } {
  const [origemLon, origemLat] = anel[0]
  let area = 0
  let somaLon = 0
  let somaLat = 0
  for (let i = 0; i < anel.length; i++) {
    const proximo = anel[(i + 1) % anel.length]
    const [x1, y1] = [anel[i][0] - origemLon, anel[i][1] - origemLat]
    const [x2, y2] = [proximo[0] - origemLon, proximo[1] - origemLat]
    const cruzado = x1 * y2 - x2 * y1
    area += cruzado / 2
    somaLon += (x1 + x2) * cruzado
    somaLat += (y1 + y2) * cruzado
  }
  if (area === 0) return { lon: origemLon, lat: origemLat, area }
  return { lon: origemLon + somaLon / (6 * area), lat: origemLat + somaLat / (6 * area), area }
}
