// Pedido de permissão do GPS atrás de uma interface do projeto, como o Localizador.
export interface PermissaoDeLocalizacao {
  // Resolve quando não há mais um pedido esperando a resposta da pessoa.
  aguardarResposta(): Promise<void>
}

/**
 * Lê o pedido de permissão pela API do navegador. Sem a API, ou se a consulta falhar, resolve na
 * hora, e o prazo do GPS conta desde o começo.
 *
 * Exemplo: `await new PermissaoDoNavegador().aguardarResposta()`
 */
export class PermissaoDoNavegador implements PermissaoDeLocalizacao {
  async aguardarResposta(): Promise<void> {
    if (!('permissions' in navigator)) return
    const status = await navigator.permissions.query({ name: 'geolocation' }).catch(() => null)
    if (status?.state !== 'prompt') return
    await new Promise<void>((resolver) =>
      status.addEventListener('change', () => resolver(), { once: true }),
    )
  }
}
