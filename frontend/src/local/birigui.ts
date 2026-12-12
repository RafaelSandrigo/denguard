import { type Coordenada, setorDoPonto } from '../agente/geo'
import type { SetoresCollection } from '../api/types'

// Retângulo que envolve os setores do município (IBGE). Só vale enquanto os setores não chegam
// (ou se o GET /setores falhar); a API continua conferindo o ponto exato no envio.
const LIMITES = { sul: -21.392, norte: -21.235, oeste: -50.414, leste: -50.294 }

// Onde o mapa da escolha abre quando ainda não há um ponto.
export const CENTRO_DE_BIRIGUI: Coordenada = { lat: -21.295, lon: -50.3343 }

/**
 * Se o ponto está em Birigui: dentro de algum setor ou, sem os setores, dentro dos limites.
 *
 * Exemplo: `dentroDeBirigui(setores, { lat: -21.295, lon: -50.3343 })` devolve `true`
 */
export function dentroDeBirigui(setores: SetoresCollection | null, ponto: Coordenada): boolean {
  if (setores) return setorDoPonto(setores, ponto) !== null
  const { lat, lon } = ponto
  return lat >= LIMITES.sul && lat <= LIMITES.norte && lon >= LIMITES.oeste && lon <= LIMITES.leste
}
