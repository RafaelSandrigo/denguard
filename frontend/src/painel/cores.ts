// Escala sequencial de creme a vinho: quanto mais escuro, mais urgente o setor. O texto sobre
// cada cor é escolhido para passar de 4,5:1 de contraste (escuro nas quatro primeiras).
const CORES_QUINTIL = [
  { cor: '#EFE2B8', texto: '#1B1A12' },
  { cor: '#F2C36B', texto: '#1B1A12' },
  { cor: '#EE9A4D', texto: '#1B1A12' },
  { cor: '#E0623F', texto: '#1B1A12' },
  { cor: '#B5243A', texto: '#FFFFFF' },
] as const

export type FaixaPrioridade = { ate: number; cor: string; texto: string; rotulo: string }

const formatar = (valor: number) => valor.toFixed(2).replace('.', ',')

/**
 * Divide as prioridades em quintis: o vermelho mais escuro marca os 20% de setores mais
 * prioritários da cidade. Faixas fixas (0,2 em 0,2) deixariam o mapa quase todo de uma cor,
 * porque o risco estrutural de Birigui se concentra em valores baixos.
 *
 * Exemplo: `calcularFaixas([0.1, 0.3, 0.84])[4].cor` devolve `'#B5243A'`
 */
export function calcularFaixas(prioridades: number[]): FaixaPrioridade[] {
  if (prioridades.length === 0)
    throw new RangeError('esperado ao menos uma prioridade; veio lista vazia')
  const ordenadas = [...prioridades].sort((a, b) => a - b)
  const corte = (fracao: number) =>
    ordenadas[Math.min(Math.floor(ordenadas.length * fracao), ordenadas.length - 1)]
  const limites = [corte(0.2), corte(0.4), corte(0.6), corte(0.8), Infinity]
  return limites.map((ate, indice) => ({
    ate,
    ...CORES_QUINTIL[indice],
    rotulo: indice === 4 ? `${formatar(limites[3])} ou mais` : `até ${formatar(ate)}`,
  }))
}

/**
 * Faixa em que a prioridade cai: a primeira cujo limite a supera.
 *
 * Exemplo: `faixaPrioridade(0.84, calcularFaixas(prioridades)).texto` devolve `'#FFFFFF'`
 */
export function faixaPrioridade(prioridade: number, faixas: FaixaPrioridade[]): FaixaPrioridade {
  if (prioridade < 0 || prioridade > 1) {
    throw new RangeError(`prioridade ${prioridade} fora do esperado (0 a 1)`)
  }
  return faixas.find(({ ate }) => prioridade < ate) ?? faixas[faixas.length - 1]
}

/**
 * Cor do setor no mapa, pela faixa da prioridade.
 *
 * Exemplo: `corPrioridade(0.84, calcularFaixas(prioridades))`
 */
export function corPrioridade(prioridade: number, faixas: FaixaPrioridade[]): string {
  return faixaPrioridade(prioridade, faixas).cor
}
