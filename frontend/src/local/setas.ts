const PASSO_PX = 20
// Com Shift o passo triplica, como as setas do mapa do Leaflet.
const PASSO_RAPIDO_PX = PASSO_PX * 3

const DIRECOES: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

/**
 * Quanto a tecla move o marcador, em pixels da tela; null para teclas que não são setas.
 *
 * Exemplo: `deslocamentoDaSeta('ArrowUp', false)` devolve `[0, -20]`
 */
export function deslocamentoDaSeta(tecla: string, rapido: boolean): [number, number] | null {
  const direcao = DIRECOES[tecla]
  if (!direcao) return null
  const passo = rapido ? PASSO_RAPIDO_PX : PASSO_PX
  return [direcao[0] * passo, direcao[1] * passo]
}
