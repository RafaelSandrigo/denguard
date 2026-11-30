import type { Coordenada } from '../agente/geo'
import { HttpRequestError } from '../api/httpClient'

/**
 * O mesmo 422 que a API devolve para um ponto fora dos setores carregados, com a mensagem
 * técnica e os `campos` lat e lon, para a tela traduzir igual com e sem `?mock`.
 *
 * Exemplo: `throw erroForaDosSetores('/api/v1/visitas', { lat: -23.55, lon: -46.63 })`
 */
export function erroForaDosSetores(path: string, ponto: Coordenada): HttpRequestError {
  const detalhe = `fora dos setores carregados: lat ${ponto.lat}, lon ${ponto.lon}; esperado ponto dentro de um setor`
  return new HttpRequestError(path, 422, 'POST', 'Dados inválidos: lat, lon.', {
    lat: [detalhe],
    lon: [detalhe],
  })
}
