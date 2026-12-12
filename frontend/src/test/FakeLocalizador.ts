import type { Localizador, Posicao } from '../agente/localizador'

// Fake nomeado do GPS: responde com a posição dada ou, sem ela, nunca responde (permissão
// sem resposta).
export class FakeLocalizador implements Localizador {
  private readonly posicao: Posicao | null

  constructor(posicao: Posicao | null) {
    this.posicao = posicao
  }

  obterPosicao(): Promise<Posicao> {
    const { posicao } = this
    return posicao ? Promise.resolve(posicao) : new Promise(() => {})
  }
}
