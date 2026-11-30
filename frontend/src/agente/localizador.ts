import type { Coordenada } from './geo'

export type Posicao = Coordenada & { precisao_m: number }

// GPS atrás de uma interface do projeto: a tela não chama navigator.geolocation direto.
export interface Localizador {
  obterPosicao(): Promise<Posicao>
}

const MENSAGENS_ERRO: Record<number, string> = {
  1: 'Permissão de localização negada. Libere a localização do navegador para este site.',
  2: 'Não foi possível obter a localização. Vá para um lugar aberto e tente de novo.',
  3: 'A localização demorou demais. Tente de novo.',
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
        rejeitar(new Error('Este navegador não informa a localização.'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) =>
          resolver({ lat: coords.latitude, lon: coords.longitude, precisao_m: coords.accuracy }),
        (erro) => rejeitar(new Error(MENSAGENS_ERRO[erro.code] ?? erro.message)),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      )
    })
  }
}
