import type { FeatureCollection, MultiPolygon, Point, Polygon } from 'geojson'

// Formatos do docs/db/CONTRATO_API.md. Campos em pt-BR porque espelham o JSON da API.

export type SetorProps = {
  cd_setor: string
  rotulo: string
  bairro: string
  domicilios: number
  risco_estrutural: number
  imoveis_trabalhados_30d: number
  imoveis_com_foco_30d: number
  cobertura_30d: number
  indice_foco_30d: number | null
  foco_estimado: boolean
  pe_total: number
  pe_vencidos: number
  denuncias_pendentes: number
  c_risco: number
  c_sem_cobertura: number
  c_foco: number
  c_pe: number
  prioridade: number
  ponto_cego: boolean
  ranking: number
}

export type NivelAlerta = 1 | 2 | 3 | 4
export type Tendencia = 'subindo' | 'caindo' | 'estavel'

export type SemanaHistorico = { se: number; casos_est: number; nivel: NivelAlerta }

export type DiaPrevisao = { data: string; temp_min: number; temp_max: number; precip_mm: number }

export type Alerta = {
  geocode: string
  municipio: string
  se: number
  data_ini_se: string
  nivel: NivelAlerta
  casos_est: number
  rt: number
  tendencia: Tendencia
  historico: SemanaHistorico[]
  previsao: DiaPrevisao[]
}

export type SetoresCollection = FeatureCollection<Polygon | MultiPolygon, SetorProps> & {
  data_referencia: string
}

export type CategoriaPe =
  | 'borracharia'
  | 'lava_rapido'
  | 'pneus'
  | 'desmanche'
  | 'sucata_reciclagem'
  | 'cemiterio'
  | 'outro'

export type PrecisaoGeo = 'endereco' | 'rua' | 'cep' | 'manual'

export type PontoEstrategicoProps = {
  id: number
  nome: string
  categoria: CategoriaPe
  cnae: string | null
  endereco: string | null
  precisao_geo: PrecisaoGeo
  origem: string
  cd_setor: string | null
  ultima_visita: string | null
  dias_sem_vistoria: number | null
  vencido: boolean
}

export type PontosEstrategicosCollection = FeatureCollection<Point, PontoEstrategicoProps>

export type Urgencia = 'baixa' | 'moderada' | 'alta' | 'critica'

export type SetorDoPlano = {
  cd_setor: string
  rotulo: string
  prioridade: number
  motivos: string[]
}

export type PlanoSemana = {
  data_referencia: string
  alerta: { nivel: NivelAlerta; tendencia: Tendencia }
  urgencia: Urgencia
  equipes: { equipe: number; setores: SetorDoPlano[] }[]
  pontos_estrategicos_vencidos: { id: number; nome: string; dias_sem_vistoria: number | null }[]
  denuncias_pendentes: number
}
