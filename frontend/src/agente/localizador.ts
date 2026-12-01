import type { Coordenada } from './geo'

export type Posicao = Coordenada & { precisao_m: number }

// GPS atrás de uma interface do projeto: a tela não chama navigator.geolocation direto.
export interface Localizador {
  obterPosicao(): Promise<Posicao>
}

// Cada texto diz o que fazer em seguida; o erro do navegador vem em inglês e técnico.
const SEM_SINAL =
  'Não conseguimos a sua localização. Ligue o GPS do celular, vá para um lugar aberto e toque em "Atualizar localização".'
const MENSAGENS_ERRO: Record<number, string> = {
  1: 'A localização está bloqueada. Permita a localização para este site nas configurações do navegador e toque em "Atualizar localização".',
  2: SEM_SINAL,
  3: 'A localização demorou demais. Toque em "Atualizar localização" para tentar de novo.',
}

/**
 * Localização do celular pelo GPS do navegador (exige HTTPS ou localhost).
 *
 * Exemplo: `const { lat, lon } = await new LocalizadorNavegador().obterPosicao()`
 */
export class LocalizadorNavegador implements Localizador {
  obterPosicao(): Promise<Posicao> {
    return new Promise((resolver, rejeitar) => {
      if (!('geolocation' in navigator)) {
        rejeitar(
          new Error(
            'Este navegador não informa a localização. Abra o link no navegador do celular.',
          ),
        )
        return
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) =>
          resolver({ lat: coords.latitude, lon: coords.longitude, precisao_m: coords.accuracy }),
        (erro) => rejeitar(new Error(MENSAGENS_ERRO[erro.code] ?? SEM_SINAL)),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      )
    })
  }
}
