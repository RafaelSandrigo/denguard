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
  // Textos gerados pela view prioridade_setor; o front só exibe, não recalcula.
  motivos: string[]
}

export type NivelAlerta = 1 | 2 | 3 | 4
export type Tendencia = 'subindo' | 'caindo' | 'estavel'

export type SemanaHistorico = { se: number; casos_est: number | null; nivel: NivelAlerta }

export type DiaPrevisao = {
  data: string
  temp_min: number | null
  temp_max: number | null
  precip_mm: number | null
}

export type Alerta = {
  geocode: string
  municipio: string
  se: number
  data_ini_se: string
  nivel: NivelAlerta
  casos_est: number | null
  rt: number | null
  tendencia: Tendencia
  historico: SemanaHistorico[]
  previsao: DiaPrevisao[]
}

// Envelope de /ranking e /pontos-cegos: a data de referência vem uma vez só, fora da lista.
export type ListaSetores = { data_referencia: string; setores: SetorProps[] }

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

export type StatusDenuncia = 'pendente' | 'vistoriada'

// A foto não sai (só tem_foto) e a descrição já vem com telefone e e-mail mascarados pela API.
export type DenunciaProps = {
  id: number
  cd_setor: string | null
  descricao: string
  status: StatusDenuncia
  criado_em: string
  tem_foto: boolean
}

export type DenunciasCollection = FeatureCollection<Point, DenunciaProps>

// Resposta do POST /denuncias: 201 quando gravou; 200 com `duplicada: true` quando já havia denúncia
// pendente a até 30 m nas últimas 24 h (o `id` é o da existente e nada foi gravado).
export type RespostaDenuncia = { id: number; cd_setor: string; duplicada: boolean }

export type Urgencia = 'baixa' | 'moderada' | 'alta' | 'critica'

export type SetorDoPlano = {
  cd_setor: string
  rotulo: string
  prioridade: number
  motivos: string[]
}

export type PontoVencidoDoPlano = {
  id: number
  nome: string
  cd_setor: string
  dias_sem_vistoria: number | null
}

export type PlanoSemana = {
  data_referencia: string
  // SE do alerta atual; alerta, urgência e semana vêm null quando não há alerta carregado.
  semana: number | null
  agentes_por_equipe: number
  alerta: { nivel: NivelAlerta; tendencia: Tendencia } | null
  urgencia: Urgencia | null
  equipes: { equipe: number; setores: SetorDoPlano[] }[]
  pontos_estrategicos_vencidos: PontoVencidoDoPlano[]
  denuncias_pendentes: number
}
