import type { Localizador, Posicao } from '../agente/localizador'

type Pedido = {
  resolver: (posicao: Posicao) => void
  rejeitar: (motivo: Error) => void
}

/**
 * Fake nomeado do GPS em que o teste decide quando, e em que ordem, cada pedido é respondido.
 *
 * Exemplo: `gps.obterPosicao(); gps.pedidos[0].resolver({ lat: -21.29, lon: -50.34, precisao_m: 5 })`
 */
export class FakeLocalizadorControlado implements Localizador {
  readonly pedidos: Pedido[] = []

  obterPosicao(): Promise<Posicao> {
    return new Promise((resolver, rejeitar) => this.pedidos.push({ resolver, rejeitar }))
  }
}
