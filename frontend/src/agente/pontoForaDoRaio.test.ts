import { describe, expect, it } from 'vitest'
import { semPontoForaDoRaio, VISITA_VAZIA } from './visita'

const ESCOLHIDA = { ...VISITA_VAZIA, ponto_estrategico_id: 7 }

describe('semPontoForaDoRaio', () => {
  it('mantém o ponto que continua entre os próximos', () => {
    expect(semPontoForaDoRaio(ESCOLHIDA, [{ id: 7 }]).ponto_estrategico_id).toBe(7)
  })

  it('tira o ponto que ficou para trás quando o local mudou', () => {
    expect(semPontoForaDoRaio(ESCOLHIDA, [{ id: 8 }]).ponto_estrategico_id).toBeNull()
  })
})
