import { describe, expect, it } from 'vitest'
import { SETORES_DO_CENTRO } from '../test/setoresDoCentro'
import { CENTRO_DE_BIRIGUI, dentroDeBirigui } from './birigui'

const SAO_PAULO = { lat: -23.55, lon: -46.63 }

describe('dentroDeBirigui', () => {
  it('confere pelos setores quando eles já chegaram', () => {
    expect(dentroDeBirigui(SETORES_DO_CENTRO, CENTRO_DE_BIRIGUI)).toBe(true)
    // Dentro do retângulo do município, mas fora do único setor.
    expect(dentroDeBirigui(SETORES_DO_CENTRO, { lat: -21.25, lon: -50.34 })).toBe(false)
  })

  it('usa os limites do município sem os setores', () => {
    expect(dentroDeBirigui(null, CENTRO_DE_BIRIGUI)).toBe(true)
    expect(dentroDeBirigui(null, SAO_PAULO)).toBe(false)
  })
})
