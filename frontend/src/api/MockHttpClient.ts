import alerta from '../mocks/alerta.json'
import { type FontesPlano, montarPlanoSemana } from '../mocks/planoSemana'
import pontosCegos from '../mocks/pontos_cegos.json'
import pontosEstrategicos from '../mocks/pontos_estrategicos.json'
import ranking from '../mocks/ranking.json'
import setores from '../mocks/setores.json'
import { registrarVisitaMock } from '../mocks/visitaMock'
import type { HttpClient } from './httpClient'

// Respostas falsas no formato do CONTRATO_API.md, para construir o painel antes da API existir.
// Os setores têm a geometria real da F1 (IBGE) e valores de visita inventados.
// O alerta é o real da F3 (InfoDengue e Open-Meteo), montado a partir dos CSVs de etl/f3-infodengue-clima/saida/.
// Os pontos estratégicos são fictícios (nomes "exemplo N"), sem nenhuma empresa real.
// Trocar por FetchHttpClient em main.tsx quando os endpoints do backend estiverem prontos.
const RESPOSTAS: Record<string, unknown> = {
  '/api/v1/setores': setores,
  '/api/v1/alerta': alerta,
  '/api/v1/ranking?limite=10': ranking,
  '/api/v1/pontos-cegos': pontosCegos,
  '/api/v1/pontos-estrategicos': pontosEstrategicos,
}

const FONTES_PLANO = { setores, alerta, pontos: pontosEstrategicos } as unknown as FontesPlano

/**
 * HttpClient que responde com os mocks de src/mocks/.
 *
 * Exemplo: `<App http={new MockHttpClient()} />`
 */
export class MockHttpClient implements HttpClient {
  async getJson<T>(path: string): Promise<T> {
    if (path.startsWith('/api/v1/plano-semana?')) return responderPlano(path) as T
    if (!(path in RESPOSTAS)) {
      throw new Error(
        `MockHttpClient: sem mock para "${path}"; esperado um de ${Object.keys(RESPOSTAS).join(', ')}`,
      )
    }
    return RESPOSTAS[path] as T
  }

  private visitasRegistradas = 0

  async postForm<T>(path: string, form: FormData): Promise<T> {
    if (path !== '/api/v1/visitas') {
      throw new Error(`MockHttpClient: sem mock de POST para "${path}"; esperado /api/v1/visitas`)
    }
    this.visitasRegistradas += 1
    return registrarVisitaMock(FONTES_PLANO.setores, form, this.visitasRegistradas) as T
  }
}

function responderPlano(path: string) {
  const query = new URLSearchParams(path.split('?')[1])
  return montarPlanoSemana(
    FONTES_PLANO,
    Number(query.get('equipes')),
    Number(query.get('setores_por_equipe')),
  )
}
