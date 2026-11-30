import type { HttpClient } from './httpClient'
import type {
  Alerta,
  DenunciasCollection,
  ListaSetores,
  PlanoSemana,
  PontosEstrategicosCollection,
  SetoresCollection,
  SetorProps,
} from './types'

/**
 * Denúncias de moradores ainda não vistoriadas, em GeoJSON, para a camada do mapa.
 *
 * Exemplo: `const denuncias = await fetchDenunciasPendentes(new FetchHttpClient())`
 */
export function fetchDenunciasPendentes(http: HttpClient): Promise<DenunciasCollection> {
  return http.getJson<DenunciasCollection>('/api/v1/denuncias?status=pendente')
}

/**
 * Plano da semana gerado pela API a partir da view: setores por equipe, com os motivos.
 *
 * Exemplo: `const plano = await fetchPlanoSemana(new FetchHttpClient(), 4, 3)`
 */
export function fetchPlanoSemana(
  http: HttpClient,
  equipes: number,
  setoresPorEquipe: number,
): Promise<PlanoSemana> {
  return http.getJson<PlanoSemana>(
    `/api/v1/plano-semana?equipes=${equipes}&setores_por_equipe=${setoresPorEquipe}`,
  )
}

/**
 * Pontos estratégicos (borracharias, ferros-velhos...) em GeoJSON, com a situação da vistoria.
 *
 * Exemplo: `const pontos = await fetchPontosEstrategicos(new FetchHttpClient())`
 */
export function fetchPontosEstrategicos(http: HttpClient): Promise<PontosEstrategicosCollection> {
  return http.getJson<PontosEstrategicosCollection>('/api/v1/pontos-estrategicos')
}

/**
 * Os setores mais prioritários, sem geometria, em ordem de ranking.
 *
 * Exemplo: `const top10 = await fetchRanking(new FetchHttpClient())`
 */
export function fetchRanking(http: HttpClient, limite = 10): Promise<SetorProps[]> {
  return http
    .getJson<ListaSetores>(`/api/v1/ranking?limite=${limite}`)
    .then(({ setores }) => setores)
}

/**
 * Setores de risco alto quase sem vistoria, do maior risco estrutural para o menor.
 *
 * Exemplo: `const cegos = await fetchPontosCegos(new FetchHttpClient())`
 */
export function fetchPontosCegos(http: HttpClient): Promise<SetorProps[]> {
  return http.getJson<ListaSetores>('/api/v1/pontos-cegos').then(({ setores }) => setores)
}

/**
 * Setores com a prioridade da view prioridade_setor, em GeoJSON.
 *
 * Exemplo: `const setores = await fetchSetores(new FetchHttpClient())`
 */
export function fetchSetores(http: HttpClient): Promise<SetoresCollection> {
  return http.getJson<SetoresCollection>('/api/v1/setores')
}

/**
 * Alerta da semana mais recente (view alerta_atual), com 12 semanas de histórico e a previsão do tempo.
 *
 * Exemplo: `const { nivel, tendencia } = await fetchAlerta(new FetchHttpClient())`
 */
export function fetchAlerta(http: HttpClient): Promise<Alerta> {
  return http.getJson<Alerta>('/api/v1/alerta')
}
