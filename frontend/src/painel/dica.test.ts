import { describe, expect, it } from 'vitest'
import { posicionarDica } from './dica'

const AREA = { largura: 500, altura: 240 }
const DICA = { largura: 120, altura: 60 }

describe('posicionarDica', () => {
  it('centraliza em cima da barra do meio', () => {
    const barra = { esquerda: 230, direita: 270, topo: 150 }
    expect(posicionarDica(barra, DICA, AREA)).toEqual({ left: 190, top: 82 })
  })

  it('encosta na borda na ponta esquerda', () => {
    expect(posicionarDica({ esquerda: 0, direita: 40, topo: 150 }, DICA, AREA).left).toBe(0)
  })

  it('encosta na borda na ponta direita', () => {
    const { left } = posicionarDica({ esquerda: 460, direita: 500, topo: 150 }, DICA, AREA)
    expect(left + DICA.largura).toBe(AREA.largura)
  })

  it('vai para o lado quando a barra é alta demais', () => {
    const meio = posicionarDica({ esquerda: 230, direita: 270, topo: 10 }, DICA, AREA)
    expect(meio).toEqual({ left: 278, top: 10 })
    const ponta = posicionarDica({ esquerda: 460, direita: 500, topo: 10 }, DICA, AREA)
    expect(ponta).toEqual({ left: 332, top: 10 })
  })

  it('não sai de um gráfico mais estreito que a dica', () => {
    const estreito = { largura: 100, altura: 240 }
    const { left } = posicionarDica({ esquerda: 60, direita: 90, topo: 10 }, DICA, estreito)
    expect(left).toBe(0)
  })
})
