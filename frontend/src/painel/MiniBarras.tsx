import { alturasBarras } from './alerta'

type MiniBarrasProps = {
  valores: (number | null)[]
  cores: string[]
  rotulo: string
  largura?: number
  altura?: number
}

const ESPACO = 3

/**
 * Minigráfico de barras em SVG, sem biblioteca: o painel só precisa de poucas barras.
 *
 * Exemplo: `<MiniBarras valores={[29, 30, 76]} cores={['#2e9d4f']} rotulo="Casos por semana" />`
 */
export function MiniBarras({
  valores,
  cores,
  rotulo,
  largura = 240,
  altura = 56,
}: MiniBarrasProps) {
  const larguraBarra = (largura - ESPACO * (valores.length - 1)) / valores.length
  const alturas = alturasBarras(valores, altura - 2)

  return (
    <svg
      viewBox={`0 0 ${largura} ${altura}`}
      height={altura}
      preserveAspectRatio="none"
      role="img"
      aria-label={rotulo}
    >
      {alturas.map((alturaBarra, indice) => (
        <rect
          key={indice}
          x={indice * (larguraBarra + ESPACO)}
          y={altura - Math.max(alturaBarra, 1)}
          width={larguraBarra}
          height={Math.max(alturaBarra, 1)}
          rx={2}
          fill={cores[indice] ?? cores[cores.length - 1]}
        >
          <title>{valores[indice]?.toLocaleString('pt-BR') ?? 'sem dado'}</title>
        </rect>
      ))}
    </svg>
  )
}
