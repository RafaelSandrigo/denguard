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
  return faixas[indiceFaixa(prioridade, faixas)].cor
}

/**
 * Posição da faixa da prioridade, de 0 (quintil mais baixo) a 4 (mais alto).
 *
 * Exemplo: `indiceFaixa(0.84, calcularFaixas(prioridades))` devolve `4`
 */
export function indiceFaixa(prioridade: number, faixas: FaixaPrioridade[]): number {
  if (prioridade < 0 || prioridade > 1) {
    throw new RangeError(`prioridade ${prioridade} fora do esperado (0 a 1)`)
  }
  const indice = faixas.findIndex(({ ate }) => prioridade < ate)
  return indice === -1 ? faixas.length - 1 : indice
}

/**
 * Cor do texto que fica legível sobre a cor da faixa: escuro nos amarelos, branco nos vermelhos.
 *
 * Exemplo: `textoSobreFaixa(4)` devolve `'#ffffff'`
 */
export function textoSobreFaixa(indice: number): string {
  return indice >= 3 ? '#ffffff' : '#3b2a06'
}

// Uma cor por equipe do plano, no mapa, na lista e no resumo. São 6 porque o painel vai até 6 equipes.
const CORES_EQUIPE = ['#0C4256', '#E07A1F', '#5C9BC4', '#8B4A9C', '#2E8B57', '#B5485D'] as const

/**
 * Cor da equipe do plano, pelo número que a API devolve (a partir de 1).
 *
 * Exemplo: `corEquipe(1)` devolve `'#0C4256'`
 */
export function corEquipe(equipe: number): string {
  if (equipe < 1) throw new RangeError(`equipe ${equipe}; esperado 1 ou mais`)
  return CORES_EQUIPE[(equipe - 1) % CORES_EQUIPE.length]
}
