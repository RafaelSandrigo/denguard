import { registrarDenunciaMock } from '../mocks/denunciaMock'
import { type FontesPlano, montarPlanoSemana } from '../mocks/planoSemana'
import { registrarVisitaMock } from '../mocks/visitaMock'
import type { HttpClient } from './httpClient'
import type { Alerta, PontosEstrategicosCollection, SetoresCollection } from './types'

// Respostas falsas no formato do CONTRATO_API.md, para construir o painel antes da API existir.
// Os setores têm a geometria real da F1 (IBGE) e valores de visita inventados.
// O alerta é o real da F3 (InfoDengue e Open-Meteo), montado a partir dos CSVs de etl/f3-infodengue-clima/saida/.
// Os pontos estratégicos são fictícios (nomes "exemplo N"), sem nenhuma empresa real.
// As denúncias também: textos genéricos em pontos sorteados nos setores com pendência.
// Cada JSON é carregado sob demanda (import dinâmico): em produção, com a API real, eles nem são baixados.
const CARREGAR: Record<string, () => Promise<unknown>> = {
  '/api/v1/denuncias?status=pendente': () =>
    import('../mocks/denuncias.json').then((m) => m.default),
  '/api/v1/setores': () => import('../mocks/setores.json').then((m) => m.default),
  '/api/v1/alerta': () => import('../mocks/alerta.json').then((m) => m.default),
  '/api/v1/ranking?limite=10': () => import('../mocks/ranking.json').then((m) => m.default),
  '/api/v1/pontos-cegos': () => import('../mocks/pontos_cegos.json').then((m) => m.default),
  '/api/v1/pontos-estrategicos': () =>
    import('../mocks/pontos_estrategicos.json').then((m) => m.default),
}

type RegistrarMock = (setores: SetoresCollection, form: FormData, id: number) => unknown

// POSTs que o mock imita; os dois acham o setor pelo ponto, como a API faz com ST_Contains.
const REGISTRAR: Record<string, RegistrarMock> = {
  '/api/v1/visitas': registrarVisitaMock,
  '/api/v1/denuncias': registrarDenunciaMock,
}

async function carregarFontes(): Promise<FontesPlano> {
  const [setores, alerta, pontos] = await Promise.all([
    CARREGAR['/api/v1/setores'](),
    CARREGAR['/api/v1/alerta'](),
    CARREGAR['/api/v1/pontos-estrategicos'](),
  ])
  return {
    setores: setores as SetoresCollection,
    alerta: alerta as Alerta,
    pontos: pontos as PontosEstrategicosCollection,
  }
}

/**
 * HttpClient que responde com os mocks de src/mocks/.
 *
 * Exemplo: `<App http={new MockHttpClient()} />`
 */
export class MockHttpClient implements HttpClient {
  private registros = 0

  async getJson<T>(path: string): Promise<T> {
    if (path.startsWith('/api/v1/plano-semana?')) return (await responderPlano(path)) as T
    const carregar = CARREGAR[path]
    if (!carregar) {
      throw new Error(
        `MockHttpClient: sem mock para "${path}"; esperado um de ${Object.keys(CARREGAR).join(', ')}`,
      )
    }
    return (await carregar()) as T
  }

  async postForm<T>(path: string, form: FormData): Promise<T> {
    const registrar = REGISTRAR[path]
    if (!registrar) {
      throw new Error(
        `MockHttpClient: sem mock de POST para "${path}"; esperado um de ${Object.keys(REGISTRAR).join(', ')}`,
      )
    }
    this.registros += 1
    const { setores } = await carregarFontes()
    return registrar(setores, form, this.registros) as T
  }
}

async function responderPlano(path: string) {
  const query = new URLSearchParams(path.split('?')[1])
  return montarPlanoSemana(
    await carregarFontes(),
    Number(query.get('equipes')),
    Number(query.get('setores_por_equipe')),
  )
}
