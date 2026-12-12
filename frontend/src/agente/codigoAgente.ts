const CHAVE_AGENTE = 'denguard.agente'

/**
 * Código do agente guardado no aparelho, para não ser digitado a cada visita.
 *
 * Exemplo: `lerAgente()` devolve `'ACE-03'`, ou `''` na primeira vez
 */
export function lerAgente(): string {
  try {
    return localStorage.getItem(CHAVE_AGENTE) ?? ''
  } catch {
    return ''
  }
}

/**
 * Guarda o código depois de uma visita completa.
 *
 * Exemplo: `guardarAgente('ACE-03')`
 */
export function guardarAgente(agente: string): void {
  try {
    localStorage.setItem(CHAVE_AGENTE, agente.trim())
  } catch {
    // Sem armazenamento (aba anônima): o agente só digita de novo na próxima visita.
  }
}
