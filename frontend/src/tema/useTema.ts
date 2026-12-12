import { useLayoutEffect, useState } from 'react'
import { aplicarTema, salvarTema, type Tema, temaDoNavegador } from './tema'

/**
 * Tema atual do painel e a função do botão de lua e sol.
 *
 * Exemplo: `const { tema, alternarTema } = useTema()`
 */
export function useTema(): { tema: Tema; alternarTema: () => void } {
  const [tema, setTema] = useState<Tema>(temaDoNavegador)
  // Antes da pintura, para o painel não piscar no claro nem baixar a logo do outro tema.
  useLayoutEffect(() => aplicarTema(tema), [tema])
  // Só o clique salva: quem nunca escolheu continua seguindo o sistema.
  const alternarTema = () => {
    const novo = tema === 'escuro' ? 'claro' : 'escuro'
    salvarTema(novo)
    setTema(novo)
  }
  return { tema, alternarTema }
}
