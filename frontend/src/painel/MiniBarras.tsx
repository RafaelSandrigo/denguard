import type { CSSProperties } from 'react'
import { alturasBarras } from './alerta'

export type MiniBarra = { valor: number | null; cor: string; apagada?: boolean; dica?: string }

type MiniBarrasProps = { barras: MiniBarra[]; rotulo: string; alturaMinima?: number }

// Barra zerada ainda aparece, para o período não parecer mais curto do que é. Quem precisa de
// altura fiel ao valor (chuva) passa alturaMinima 0.
const ALTURA_MINIMA = 6

/**
 * Minigráfico de barras dos cards, sem biblioteca: o painel só precisa de poucas barras.
 *
 * Exemplo: `<MiniBarras barras={[{ valor: 76, cor: 'var(--hot)' }]} rotulo="Casos por semana" />`
 */
export function MiniBarras({ barras, rotulo, alturaMinima = ALTURA_MINIMA }: MiniBarrasProps) {
  const alturas = alturasBarras(
    barras.map(({ valor }) => valor),
    100,
  )
  return (
    <span className="mini-barras" role="img" aria-label={rotulo}>
      {barras.map(({ valor, cor, apagada, dica }, indice) => (
        // A dica fica na coluna inteira: uma barra baixa ou zerada não teria onde parar o mouse.
        <span
          key={indice}
          className="mini-barras__coluna"
          title={dica ?? valor?.toLocaleString('pt-BR') ?? 'sem dado'}
        >
          <span
            className={
              apagada ? 'mini-barras__barra mini-barras__barra--apagada' : 'mini-barras__barra'
            }
            style={
              {
                height: `${Math.max(alturas[indice], alturaMinima)}%`,
                background: cor,
                '--ordem': indice,
              } as CSSProperties
            }
          />
        </span>
      ))}
    </span>
  )
}
