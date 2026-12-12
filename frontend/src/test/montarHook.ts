import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { vi } from 'vitest'

// O mínimo de DOM que o react-dom toca ao montar um componente que não desenha nada. Evita
// trazer jsdom só para testar hooks.
function criarFakeContainer(): Element {
  const semEventos = { addEventListener: () => {}, removeEventListener: () => {} }
  const documento = { ...semEventos, nodeType: 9 }
  const elemento = {
    nodeType: 1,
    nodeName: 'DIV',
    tagName: 'DIV',
    namespaceURI: 'http://www.w3.org/1999/xhtml',
  }
  return { ...semEventos, ...elemento, ownerDocument: documento } as unknown as Element
}

/**
 * Monta um hook de verdade, com estado e efeitos. Chame `vi.unstubAllGlobals()` no `afterEach`.
 *
 * Exemplo: `const hook = await montarHook(useLocalizacao, localizador); hook.atual.buscando`
 */
export async function montarHook<Entrada, Saida>(
  usarHook: (entrada: Entrada) => Saida,
  inicial: Entrada,
) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('window', { HTMLIFrameElement: class {} })
  const resultado = {} as { atual: Saida }
  function Sonda({ entrada }: { entrada: Entrada }) {
    resultado.atual = usarHook(entrada)
    return null
  }
  const raiz = createRoot(criarFakeContainer())
  const atualizar = (entrada: Entrada) =>
    act(async () => raiz.render(createElement(Sonda, { entrada })))
  await atualizar(inicial)
  return Object.assign(resultado, { atualizar })
}
