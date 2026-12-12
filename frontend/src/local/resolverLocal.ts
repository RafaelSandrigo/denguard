import type { Coordenada } from '../agente/geo'
import type { Posicao } from '../agente/localizador'
import type { SetoresCollection } from '../api/types'
import { dentroDeBirigui } from './birigui'

// precisao_m nulo = a pessoa marcou o ponto no mapa; o GPS informa a precisão.
export type Local = Coordenada & { precisao_m: number | null }

// Por que a escolha no mapa está aberta.
export type Motivo = 'gps' | 'fora' | 'correcao'

export type SituacaoLocal = {
  gps: Posicao | null
  buscando: boolean
  manual: Coordenada | null
  // Aberta a pedido da pessoa ("Alterar", "Corrigir local" ou nova tentativa do GPS).
  aberta: boolean
  setores: SetoresCollection | null
}

export type LocalResolvido = { local: Local | null; motivo: Motivo | null }

/**
 * Qual local vale (o marcado à mão vence o GPS; GPS fora de Birigui não vale) e se a escolha no
 * mapa deve aparecer. `motivo` nulo = não aparece.
 *
 * Exemplo: `resolverLocal({ gps: null, buscando: false, manual: null, aberta: false, setores }).motivo` devolve `'gps'`
 */
export function resolverLocal(situacao: SituacaoLocal): LocalResolvido {
  const { gps, buscando, manual, aberta, setores } = situacao
  const gpsNaCidade = gps && dentroDeBirigui(setores, gps) ? gps : null
  const local = manual ? { ...manual, precisao_m: null } : gpsNaCidade
  if (!aberta && (local || buscando)) return { local, motivo: null }
  if (local) return { local, motivo: 'correcao' }
  return { local, motivo: gps ? 'fora' : 'gps' }
}
