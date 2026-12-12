import type { PermissaoDeLocalizacao } from '../local/permissaoDeLocalizacao'

/**
 * Fake nomeado do pedido de permissão: fica em aberto até o teste chamar `responder`.
 *
 * Exemplo: `const permissao = new FakePermissao(); permissao.responder()`
 */
export class FakePermissao implements PermissaoDeLocalizacao {
  private readonly espera: Promise<void>
  responder: () => void = () => {}

  constructor() {
    this.espera = new Promise((resolver) => (this.responder = resolver))
  }

  aguardarResposta(): Promise<void> {
    return this.espera
  }
}
