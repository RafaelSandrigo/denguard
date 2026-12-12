export type Retangulo = { left: number; top: number; width: number; height: number }
export type Flip = { dx: number; dy: number; sx: number; sy: number }

/**
 * Deslocamento e escala que põem `alvo` exatamente sobre `origem` (técnica FLIP): o popup começa
 * com essa transformação e anima até a posição final, como se nascesse do card clicado.
 *
 * Exemplo: `calcularFlip(card.getBoundingClientRect(), retanguloDoPopup)`
 */
export function calcularFlip(origem: Retangulo, alvo: Retangulo): Flip {
  if (alvo.width <= 0 || alvo.height <= 0) {
    throw new RangeError(`alvo ${alvo.width}×${alvo.height}; esperado largura e altura positivas`)
  }
  return {
    dx: origem.left + origem.width / 2 - (alvo.left + alvo.width / 2),
    dy: origem.top + origem.height / 2 - (alvo.top + alvo.height / 2),
    sx: origem.width / alvo.width,
    sy: origem.height / alvo.height,
  }
}

/**
 * Retângulo de um popup centralizado no container, sem medir o popup na tela: no meio da
 * animação o `getBoundingClientRect` dele já viria transformado.
 *
 * Exemplo: `retanguloCentral(mapa.getBoundingClientRect(), 800, 460)`
 */
export function retanguloCentral(container: Retangulo, width: number, height: number): Retangulo {
  return {
    left: container.left + (container.width - width) / 2,
    top: container.top + (container.height - height) / 2,
    width,
    height,
  }
}
