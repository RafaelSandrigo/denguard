// Tudo em pixels, a partir do canto superior esquerdo da área do gráfico.
export type Ancora = { esquerda: number; direita: number; topo: number }
export type Tamanho = { largura: number; altura: number }

const FOLGA = 8

/**
 * Onde pôr a dica de uma barra sem sair da área do gráfico: centralizada em cima da barra,
 * encostada na borda nas pontas e ao lado quando não cabe em cima.
 *
 * Exemplo: `posicionarDica({ esquerda: 0, direita: 30, topo: 120 }, dica, area)`
 */
export function posicionarDica(
  ancora: Ancora,
  dica: Tamanho,
  area: Tamanho,
): { left: number; top: number } {
  const centro = (ancora.esquerda + ancora.direita) / 2
  const acima = ancora.topo - dica.altura - FOLGA
  if (acima >= 0) {
    return { left: limitar(centro - dica.largura / 2, area.largura - dica.largura), top: acima }
  }
  const aDireita = ancora.direita + FOLGA
  const cabeADireita = aDireita + dica.largura <= area.largura
  const left = cabeADireita ? aDireita : ancora.esquerda - FOLGA - dica.largura
  return {
    left: limitar(left, area.largura - dica.largura),
    top: limitar(ancora.topo, area.altura - dica.altura),
  }
}

function limitar(valor: number, maximo: number): number {
  return Math.max(0, Math.min(valor, maximo))
}
