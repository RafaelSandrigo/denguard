/**
 * Se a pessoa pediu menos movimento no sistema: o mapa pula para o lugar em vez de voar.
 *
 * Exemplo: `mapa.fitBounds(limites, { animate: !prefereMenosMovimento() })`
 */
export function prefereMenosMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
