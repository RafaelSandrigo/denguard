import type { Localizador, Posicao } from '../agente/localizador'

export const PRAZO_GPS_MS = 8000

export const GPS_DEMOROU =
  'A localização demorou demais. Tente o GPS de novo ou marque o local no mapa.'

/**
 * Desiste do GPS depois do prazo. O `timeout` do navegador não basta: ele só começa a contar
 * depois que a pessoa responde ao pedido de permissão, e sem resposta a tela ficaria parada.
 *
 * Exemplo: `new LocalizadorComPrazo(new LocalizadorNavegador()).obterPosicao()`
 */
export class LocalizadorComPrazo implements Localizador {
  private readonly origem: Localizador
  private readonly prazoMs: number

  constructor(origem: Localizador, prazoMs = PRAZO_GPS_MS) {
    this.origem = origem
    this.prazoMs = prazoMs
  }

  obterPosicao(): Promise<Posicao> {
    return new Promise((resolver, rejeitar) => {
      const prazo = setTimeout(() => rejeitar(new Error(GPS_DEMOROU)), this.prazoMs)
      this.origem
        .obterPosicao()
        .then(resolver, rejeitar)
        .finally(() => clearTimeout(prazo))
    })
  }
}
