/**
 * Endereço de outra tela mantendo o `?mock`: se o painel está no plano B da gravação, a tela
 * aberta pelo atalho também fica nele, em vez de cair na API.
 *
 * Exemplo: `linkDaTela('/agente', '?mock')` devolve `'/agente?mock'`
 */
export function linkDaTela(caminho: string, busca: string): string {
  return new URLSearchParams(busca).has('mock') ? `${caminho}?mock` : caminho
}
