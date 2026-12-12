// Alturas do lateral.css: a linha da lista e o botão "Ver todas" com o espaço acima dele.
export const ALTURA_ITEM = 50
export const ALTURA_VER_TODAS = 50
export const MINIMO_ITENS = 3
export const ESTICA_ATE = 1.25

/**
 * Quantos itens inteiros cabem na altura. A sobra é dividida entre eles, e cada um cresce no
 * máximo 25%; se a sobra for maior que isso, entra mais um item.
 *
 * Exemplo: `quantosCabem(370, 50, 3)` devolve `7`
 */
export function quantosCabem(alturaDisponivel: number, alturaItem: number, minimo: number): number {
  if (alturaItem <= 0) throw new RangeError(`alturaItem ${alturaItem}; esperado maior que zero`)
  const inteiros = Math.max(Math.floor(alturaDisponivel / alturaItem), minimo)
  const alturaEsticada = alturaDisponivel / inteiros
  return alturaEsticada > alturaItem * ESTICA_ATE ? inteiros + 1 : inteiros
}

/**
 * Itens a mostrar na coluna. Se todos couberem, não há botão "Ver todas" e a lista usa o lugar dele.
 *
 * Exemplo: `itensVisiveis(400, 269)` devolve `7`
 */
export function itensVisiveis(altura: number, total: number): number {
  if (quantosCabem(altura, ALTURA_ITEM, MINIMO_ITENS) >= total) return total
  return Math.min(total, quantosCabem(altura - ALTURA_VER_TODAS, ALTURA_ITEM, MINIMO_ITENS))
}
