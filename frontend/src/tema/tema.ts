export type Tema = 'claro' | 'escuro'

const CHAVE_TEMA = 'denguard.tema'

/**
 * Tema a usar: a escolha salva e, na primeira visita, a preferência do sistema.
 *
 * Exemplo: `escolherTema(null, true)` devolve `'escuro'`
 */
export function escolherTema(salvo: string | null, prefereEscuro: boolean): Tema {
  if (salvo === 'claro' || salvo === 'escuro') return salvo
  return prefereEscuro ? 'escuro' : 'claro'
}

/**
 * Tema desta visita, lendo o navegador.
 *
 * Exemplo: `aplicarTema(temaDoNavegador())`
 */
export function temaDoNavegador(): Tema {
  return escolherTema(lerTemaSalvo(), window.matchMedia('(prefers-color-scheme: dark)').matches)
}

/**
 * Liga o tema na página inteira: as variáveis de tema.css trocam pelo atributo do <html>.
 *
 * Exemplo: `aplicarTema('escuro')`
 */
export function aplicarTema(tema: Tema): void {
  document.documentElement.dataset.tema = tema
}

/**
 * Guarda a escolha feita no botão, para a próxima visita.
 *
 * Exemplo: `salvarTema('escuro')`
 */
export function salvarTema(tema: Tema): void {
  try {
    localStorage.setItem(CHAVE_TEMA, tema)
  } catch {
    // Sem armazenamento (aba anônima): o tema vale só enquanto a página estiver aberta.
  }
}

function lerTemaSalvo(): string | null {
  try {
    return localStorage.getItem(CHAVE_TEMA)
  } catch {
    return null
  }
}
