import { afterEach, describe, expect, it, vi } from 'vitest'
import { FakePermissions } from '../test/FakePermissions'
import { PermissaoDoNavegador } from './permissaoDeLocalizacao'

afterEach(() => vi.unstubAllGlobals())

function aguardar(navegador: object) {
  vi.stubGlobal('navigator', navegador)
  const respondida = vi.fn()
  void new PermissaoDoNavegador().aguardarResposta().then(respondida)
  return respondida
}

const proximoCiclo = () => new Promise((resolver) => setTimeout(resolver, 0))

describe('PermissaoDoNavegador', () => {
  it.each(['granted', 'denied'] as const)('não espera com a permissão "%s"', async (estado) => {
    const respondida = aguardar({ permissions: new FakePermissions(estado) })
    await proximoCiclo()

    expect(respondida).toHaveBeenCalled()
  })

  it('espera a pessoa responder ao pedido em aberto', async () => {
    const permissions = new FakePermissions('prompt')
    const respondida = aguardar({ permissions })
    await proximoCiclo()
    expect(respondida).not.toHaveBeenCalled()

    permissions.mudarPara('granted')
    await proximoCiclo()

    expect(respondida).toHaveBeenCalled()
  })

  it('não espera em navegador sem a API de permissões', async () => {
    const respondida = aguardar({})
    await proximoCiclo()

    expect(respondida).toHaveBeenCalled()
  })
})
