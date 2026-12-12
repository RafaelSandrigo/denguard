import { describe, expect, it } from 'vitest'
import { SETORES_DO_CENTRO } from '../test/setoresDoCentro'
import { resolverLocal, type SituacaoLocal } from './resolverLocal'

const NO_CENTRO = { lat: -21.295, lon: -50.334, precisao_m: 12 }
const EM_SAO_PAULO = { lat: -23.55, lon: -46.63, precisao_m: 12 }

const situacao = (campos: Partial<SituacaoLocal>): SituacaoLocal => ({
  gps: null,
  buscando: false,
  manual: null,
  aberta: false,
  setores: SETORES_DO_CENTRO,
  ...campos,
})

describe('resolverLocal', () => {
  it('espera enquanto o GPS busca', () => {
    expect(resolverLocal(situacao({ buscando: true }))).toEqual({ local: null, motivo: null })
  })

  it('abre a escolha quando o GPS falha', () => {
    expect(resolverLocal(situacao({})).motivo).toBe('gps')
  })

  it('usa o GPS dentro de Birigui', () => {
    expect(resolverLocal(situacao({ gps: NO_CENTRO }))).toEqual({ local: NO_CENTRO, motivo: null })
  })

  it('abre a escolha quando o GPS cai fora de Birigui', () => {
    expect(resolverLocal(situacao({ gps: EM_SAO_PAULO }))).toEqual({ local: null, motivo: 'fora' })
  })

  it('o ponto marcado à mão vence o GPS e fica sem precisão', () => {
    const manual = { lat: -21.29, lon: -50.34 }
    expect(resolverLocal(situacao({ gps: EM_SAO_PAULO, manual }))).toEqual({
      local: { ...manual, precisao_m: null },
      motivo: null,
    })
  })

  it('reabre para correção mantendo o local atual', () => {
    const resolvido = resolverLocal(situacao({ gps: NO_CENTRO, aberta: true }))
    expect(resolvido).toEqual({ local: NO_CENTRO, motivo: 'correcao' })
  })

  it('continua aberta, com o motivo, enquanto o GPS tenta de novo', () => {
    expect(resolverLocal(situacao({ aberta: true, buscando: true })).motivo).toBe('gps')
  })
})
