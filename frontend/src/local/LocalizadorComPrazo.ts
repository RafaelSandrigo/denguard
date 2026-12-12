import { type Localizador, type Posicao, TIMEOUT_GPS_MS } from '../agente/localizador'
import { type PermissaoDeLocalizacao, PermissaoDoNavegador } from './permissaoDeLocalizacao'

// Folga sobre o `timeout` do navegador, para o erro dele chegar antes da nossa desistência.
const MARGEM_PRAZO_MS = 5000

export const PRAZO_GPS_MS = TIMEOUT_GPS_MS + MARGEM_PRAZO_MS

export const GPS_DEMOROU =
  'A localização demorou demais. Tente o GPS de novo ou marque o local no mapa.'

/**
 * Desiste do GPS depois do prazo. O `timeout` do navegador não basta: há navegadores que nunca
 * respondem. O prazo só começa depois da resposta ao pedido de permissão; enquanto ela não vem, a
 * saída é o botão "Marcar no mapa agora".
 *
 * Exemplo: `new LocalizadorComPrazo(new LocalizadorNavegador()).obterPosicao()`
 */
export class LocalizadorComPrazo implements Localizador {
  private readonly origem: Localizador
  private readonly permissao: PermissaoDeLocalizacao
  private readonly prazoMs: number

  constructor(
    origem: Localizador,
    permissao: PermissaoDeLocalizacao = new PermissaoDoNavegador(),
    prazoMs = PRAZO_GPS_MS,
  ) {
    this.origem = origem
    this.permissao = permissao
    this.prazoMs = prazoMs
  }

  obterPosicao(): Promise<Posicao> {
    return new Promise((resolver, rejeitar) => {
      let prazo: ReturnType<typeof setTimeout> | undefined
      let respondido = false
      const armarPrazo = () => {
        if (respondido) return
        prazo = setTimeout(() => rejeitar(new Error(GPS_DEMOROU)), this.prazoMs)
      }
      void this.permissao.aguardarResposta().then(armarPrazo, armarPrazo)
      this.origem
        .obterPosicao()
        .then(resolver, rejeitar)
        .finally(() => {
          respondido = true
          clearTimeout(prazo)
        })
    })
  }
}
