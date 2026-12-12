export type Copiador = {
  clipboard: Pick<Clipboard, 'writeText'> | undefined
  copiarPorSelecao: (texto: string) => boolean
}

/**
 * Copia o texto para a área de transferência. Tenta a Clipboard API e, se ela não existir ou
 * falhar, usa uma textarea com document.execCommand('copy'). Devolve se conseguiu copiar.
 *
 * Exemplo: `const copiou = await copiarTexto('Equipe 1...')`
 */
export async function copiarTexto(
  texto: string,
  copiador: Copiador = copiadorDoNavegador(),
): Promise<boolean> {
  if (!copiador.clipboard) return copiador.copiarPorSelecao(texto)
  try {
    await copiador.clipboard.writeText(texto)
    return true
  } catch {
    return copiador.copiarPorSelecao(texto)
  }
}

function copiadorDoNavegador(): Copiador {
  return { clipboard: navigator.clipboard, copiarPorSelecao }
}

function copiarPorSelecao(texto: string): boolean {
  const area = document.createElement('textarea')
  area.value = texto
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  try {
    return document.execCommand('copy')
  } finally {
    area.remove()
  }
}
