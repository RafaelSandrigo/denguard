import './logo.css'

type LogoProps = { tamanho: number }

// Verde-água mais escuro que o do protótipo (#7FD9C4): o fundo do v1 é claro e o tom
// claro some nele. O centro laranja é o mesmo do protótipo.
const COR_CONTORNO = '#0F7A6B'
const COR_CENTRO = '#F0A050'

/**
 * Escudo do Denguard (contorno, mira e foco laranja no centro), ao lado do nome nas três telas.
 * É decorativo: o nome ao lado já diz o que é, então fica fora da árvore de acessibilidade.
 * O desenho é o mesmo de `public/favicon.svg`.
 *
 * Exemplo: `<h1><Logo tamanho={28} />Denguard</h1>`
 */
export function Logo({ tamanho }: LogoProps) {
  return (
    <svg
      className="logo"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M20 3 L35 9 V20 C35 29 28 35 20 37 C12 35 5 29 5 20 V9 Z"
        fill="none"
        stroke={COR_CONTORNO}
        strokeWidth="2.2"
      />
      <circle cx="20" cy="20" r="5" fill={COR_CENTRO} />
      <path d="M20 11 V15 M20 25 V29 M11 20 H15 M25 20 H29" stroke={COR_CONTORNO} strokeWidth="2" />
    </svg>
  )
}
