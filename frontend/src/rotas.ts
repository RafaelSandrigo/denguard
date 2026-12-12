export type Tela = 'painel' | 'agente' | 'denuncia' | 'sobre' | 'plano-imprimir'

const TELAS_POR_PREFIXO: [string, Tela][] = [
  ['/agente', 'agente'],
  ['/denuncia', 'denuncia'],
  ['/sobre', 'sobre'],
  ['/plano/imprimir', 'plano-imprimir'],
]

/**
 * Qual tela abrir para o caminho da URL. Sem biblioteca de rotas: o nginx devolve o index.html
 * para qualquer caminho, e o que não for uma das telas de campo ou a página pública cai no painel.
 *
 * Exemplo: `telaDoCaminho('/sobre')` devolve `'sobre'`
 */
export function telaDoCaminho(caminho: string): Tela {
  const encontrada = TELAS_POR_PREFIXO.find(([prefixo]) => caminho.startsWith(prefixo))
  return encontrada?.[1] ?? 'painel'
}
