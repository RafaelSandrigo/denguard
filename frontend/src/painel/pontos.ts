import type { CategoriaPe, PontoEstrategicoProps } from '../api/types'

// Letra no marcador em vez de ícone desenhado: fica legível em 18 px e não depende de imagem
// externa (a CSP só libera imagem de https e data:, e o mapa já tem muita informação de cor).
export const CATEGORIAS: Record<CategoriaPe, { letra: string; nome: string }> = {
  borracharia: { letra: 'B', nome: 'Borracharia' },
  lava_rapido: { letra: 'L', nome: 'Lava-rápido' },
  pneus: { letra: 'P', nome: 'Pneus' },
  desmanche: { letra: 'D', nome: 'Desmanche' },
  sucata_reciclagem: { letra: 'S', nome: 'Sucata e reciclagem' },
  cemiterio: { letra: 'C', nome: 'Cemitério' },
  outro: { letra: 'O', nome: 'Outro' },
}

// Rua e CEP vêm do geocodificador (Nominatim) sem o número: o ponto pode estar a quadras dali.
const PRECISAO_APROXIMADA: Partial<Record<PontoEstrategicoProps['precisao_geo'], string>> = {
  rua: 'local aproximado (pela rua)',
  cep: 'local aproximado (pelo CEP)',
}

/**
 * Situação de vistoria do ponto estratégico, na regra de 15 dias da view.
 *
 * Exemplo: `situacaoPonto({ vencido: true, ultima_visita: '...', dias_sem_vistoria: 22 })` devolve `'vencido: 22 dias sem vistoria'`
 */
export function situacaoPonto(ponto: PontoEstrategicoProps): string {
  if (ponto.vencido && !ponto.ultima_visita) return 'vencido: nunca vistoriado'
  const dias = ponto.dias_sem_vistoria ?? 0
  const texto = dias === 1 ? '1 dia' : `${dias} dias`
  return ponto.vencido ? `vencido: ${texto} sem vistoria` : `em dia: vistoriado há ${texto}`
}

/**
 * Aviso quando a posição do ponto não é a do endereço exato; `null` quando é.
 *
 * Exemplo: `avisoPrecisao({ precisao_geo: 'cep' })` devolve `'local aproximado (pelo CEP)'`
 */
export function avisoPrecisao(ponto: PontoEstrategicoProps): string | null {
  return PRECISAO_APROXIMADA[ponto.precisao_geo] ?? null
}

/**
 * Classes CSS do marcador: cor pela situação e contorno tracejado se o local é aproximado.
 *
 * Exemplo: `classeMarcador(ponto)` devolve `'pe pe--vencido pe--aproximado'`
 */
export function classeMarcador(ponto: PontoEstrategicoProps): string {
  const classes = ['pe', ponto.vencido ? 'pe--vencido' : 'pe--em-dia']
  if (avisoPrecisao(ponto)) classes.push('pe--aproximado')
  return classes.join(' ')
}

/**
 * Categorias presentes nos pontos, na ordem de CATEGORIAS, para a legenda não listar o que
 * não aparece no mapa.
 *
 * Exemplo: `categoriasPresentes(pontos)` devolve `['borracharia', 'pneus']`
 */
export function categoriasPresentes(pontos: PontoEstrategicoProps[]): CategoriaPe[] {
  const presentes = new Set(pontos.map(({ categoria }) => categoria))
  return (Object.keys(CATEGORIAS) as CategoriaPe[]).filter((categoria) => presentes.has(categoria))
}
