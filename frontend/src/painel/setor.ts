/**
 * Separa o rótulo do setor ("Bairro · Rua principal") em título e complemento para a lista.
 *
 * Exemplo: `separarRotulo('Quemil · Rua X 2')` devolve `{ titulo: 'Quemil', complemento: 'Rua X 2' }`
 */
export function separarRotulo(rotulo: string): { titulo: string; complemento: string | null } {
  const [titulo, ...resto] = rotulo.split(' · ')
  return { titulo: titulo.trim(), complemento: resto.length ? resto.join(' · ').trim() : null }
}

/**
 * Fração de 0 a 1 como porcentagem inteira, no formato brasileiro.
 *
 * Exemplo: `formatarPercentual(0.084)` devolve `'8%'`
 */
export function formatarPercentual(fracao: number): string {
  return `${Math.round(fracao * 100)}%`
}

/**
 * Quantidade com o substantivo no singular ou no plural, para não mostrar "vencido(s)" na tela.
 *
 * Exemplo: `pluralizar(2, 'PE vencido', 'PEs vencidos')` devolve `'2 PEs vencidos'`
 */
export function pluralizar(quantidade: number, singular: string, plural: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`
}

/**
 * Número decimal com vírgula e duas casas, para prioridade e risco.
 *
 * Exemplo: `formatarIndice(0.9667)` devolve `'0,97'`
 */
export function formatarIndice(valor: number): string {
  return valor.toFixed(2).replace('.', ',')
}

const ENTIDADES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/**
 * Escapa texto vindo dos dados (nomes de rua do OSM, por exemplo) antes de entrar em HTML do Leaflet.
 *
 * Exemplo: `escaparHtml('Rua <A>')` devolve `'Rua &lt;A&gt;'`
 */
export function escaparHtml(texto: string): string {
  return texto.replace(/[&<>"']/g, (caractere) => ENTIDADES[caractere])
}
