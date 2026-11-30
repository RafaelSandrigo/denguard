import alerta from '../mocks/alerta.json'
import pontosCegos from '../mocks/pontos_cegos.json'
import ranking from '../mocks/ranking.json'
import setores from '../mocks/setores.json'
import type { HttpClient } from './httpClient'

// Respostas falsas no formato do CONTRATO_API.md, para construir o painel antes da API existir.
// Os setores têm a geometria real da F1 (IBGE) e valores de visita inventados.
// O alerta é o real da F3 (InfoDengue e Open-Meteo), montado a partir dos CSVs de etl/f3-infodengue-clima/saida/.
// Trocar por FetchHttpClient em main.tsx quando os endpoints do backend estiverem prontos.
const RESPOSTAS: Record<string, unknown> = {
  '/api/v1/setores': setores,
  '/api/v1/alerta': alerta,
  '/api/v1/ranking?limite=10': ranking,
  '/api/v1/pontos-cegos': pontosCegos,
}

/**
 * HttpClient que responde com os mocks de src/mocks/.
 *
 * Exemplo: `<App http={new MockHttpClient()} />`
 */
export class MockHttpClient implements HttpClient {
  async getJson<T>(path: string): Promise<T> {
    if (!(path in RESPOSTAS)) {
      throw new Error(
        `MockHttpClient: sem mock para "${path}"; esperado um de ${Object.keys(RESPOSTAS).join(', ')}`,
      )
    }
    return RESPOSTAS[path] as T
  }
}
