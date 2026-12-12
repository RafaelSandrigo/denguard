import escudoClaro from './denguard-escudo-claro.webp'
import escudoEscuro from './denguard-escudo-escuro.webp'
import logoClara from './denguard-logo-claro.webp'
import logoEscura from './denguard-logo-escuro.webp'
import './logo.css'

type LogoProps = { tamanho: number; versao?: 'escudo' | 'completa'; fundo?: 'tema' | 'escuro' }

// Largura e altura originais de cada par, para o navegador reservar o espaço certo.
const VERSOES = {
  escudo: { claro: escudoClaro, escuro: escudoEscuro, largura: 156, altura: 179, texto: '' },
  completa: {
    claro: logoClara,
    escuro: logoEscura,
    largura: 239,
    altura: 252,
    texto: 'Denguard · Vigilância & Planejamento · Sistema de Controle de Endemias',
  },
}

/**
 * Logo oficial do Denguard, com `tamanho` sendo a altura em px. O `escudo` serve aos lugares
 * pequenos, onde o texto ficaria ilegível, e é decorativo (o nome vai ao lado). Por padrão segue
 * o tema; `fundo="escuro"` é para faixas que pedem a versão escura em qualquer tema.
 *
 * Exemplo: `<Logo tamanho={220} versao="completa" />`
 */
export function Logo({ tamanho, versao = 'escudo', fundo = 'tema' }: LogoProps) {
  const { claro, escuro, largura, altura, texto } = VERSOES[versao]
  const medidas = {
    alt: texto,
    height: tamanho,
    width: Math.round((tamanho * largura) / altura),
  }
  if (fundo === 'escuro') return <img className="logo" src={escuro} {...medidas} />
  // Com lazy, o navegador não baixa a versão que o CSS deixou escondida, só a do tema em uso.
  return (
    <>
      <img className="logo logo--claro" src={claro} loading="lazy" {...medidas} />
      <img className="logo logo--escuro" src={escuro} loading="lazy" {...medidas} />
    </>
  )
}
