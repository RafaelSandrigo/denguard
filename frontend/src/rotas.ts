export type Tela = 'painel' | 'agente' | 'denuncia' | 'sobre' | 'plano-imprimir'

const TELAS_POR_PREFIXO: [string, Tela][] = [
  ['/painel', 'painel'],
  ['/agente', 'agente'],
  ['/denuncia', 'denuncia'],
  ['/sobre', 'sobre'],
  ['/plano/imprimir', 'plano-imprimir'],
]

/**
 * Qual tela abrir para o caminho da URL. Sem biblioteca de rotas: o nginx devolve o index.html
 * para qualquer caminho. A raiz e todo caminho desconhecido abrem a página pública, porque quem
 * chega só com o domínio ainda não conhece o projeto. O `/sobre` continua valendo para links antigos.
 *
 * Exemplo: `telaDoCaminho('/painel')` devolve `'painel'`
 */
export function telaDoCaminho(caminho: string): Tela {
  const encontrada = TELAS_POR_PREFIXO.find(([prefixo]) => caminho.startsWith(prefixo))
  return encontrada?.[1] ?? 'sobre'
}
