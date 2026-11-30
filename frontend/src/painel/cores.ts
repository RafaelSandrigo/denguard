// Escala sequencial de amarelo a vermelho: quanto mais escuro, mais urgente o setor.
const CORES_QUINTIL = ['#ffffb2', '#fecc5c', '#fd8d3c', '#f03b20', '#bd0026'] as const

export type FaixaPrioridade = { ate: number; cor: string; rotulo: string }

const formatar = (valor: number) => valor.toFixed(2).replace('.', ',')

/**
 * Divide as prioridades em quintis: o vermelho mais escuro marca os 20% de setores mais
 * prioritários da cidade. Faixas fixas (0,2 em 0,2) deixariam o mapa quase todo de uma cor,
 * porque o risco estrutural de Birigui se concentra em valores baixos.
 *
 * Exemplo: `calcularFaixas([0.1, 0.3, 0.84])[4].cor` devolve `'#bd0026'`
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
    cor: CORES_QUINTIL[indice],
    rotulo: indice === 4 ? `${formatar(limites[3])} ou mais` : `até ${formatar(ate)}`,
  }))
}

/**
 * Cor do setor no mapa: a da primeira faixa cujo limite supera a prioridade.
 *
 * Exemplo: `corPrioridade(0.84, calcularFaixas(prioridades))`
 */
export function corPrioridade(prioridade: number, faixas: FaixaPrioridade[]): string {
  if (prioridade < 0 || prioridade > 1) {
    throw new RangeError(`prioridade ${prioridade} fora do esperado (0 a 1)`)
  }
  const faixa = faixas.find(({ ate }) => prioridade < ate)
  return (faixa ?? faixas[faixas.length - 1]).cor
}
