import type { PathOptions } from 'leaflet'
import type { SetorProps } from '../api/types'
import { corPrioridade, type FaixaPrioridade } from './cores'

// O que decide a cor de um setor: a prioridade, o filtro de pontos cegos ou a equipe do plano.
export type ModoMapa =
  | { tipo: 'prioridade' }
  | { tipo: 'cegos' }
  | { tipo: 'plano'; corPorSetor: ReadonlyMap<string, string> }

const OPACIDADE = 0.7
const TINTA = 'var(--ink)'
const ESMAECIDO: PathOptions = { fillColor: 'var(--bar)', fillOpacity: 0.18 }

// Ponto cego (risco alto e quase sem visita) ganha borda tracejada: é o achado que o painel
// precisa mostrar primeiro, mesmo quando a cor sozinha não chama atenção.
const BORDA_PONTO_CEGO: PathOptions = { color: TINTA, weight: 2, dashArray: '5 4' }
const BORDA_COMUM: PathOptions = { color: 'var(--contornoSetor)', weight: 1, dashArray: undefined }
const BORDA_SELECIONADO: PathOptions = { color: TINTA, weight: 4, dashArray: undefined }

// Só a borda e a opacidade mudam: a cor continua dizendo a prioridade do setor sob o mouse.
export const ESTILO_DESTAQUE: PathOptions = {
  color: TINTA,
  weight: 3,
  dashArray: undefined,
  fillOpacity: 0.9,
}

type Contexto = { modo: ModoMapa; faixas: FaixaPrioridade[]; selecionado: string | null }

/**
 * Estilo do polígono de um setor no mapa.
 *
 * Exemplo: `estiloSetor(setor, { modo: { tipo: 'prioridade' }, faixas, selecionado: null })`
 */
export function estiloSetor(setor: SetorProps, contexto: Contexto): PathOptions {
  const preenchimento = preencher(setor, contexto)
  if (setor.cd_setor === contexto.selecionado) return { ...BORDA_SELECIONADO, ...preenchimento }
  const tracejado = setor.ponto_cego && contexto.modo.tipo !== 'plano'
  return { ...(tracejado ? BORDA_PONTO_CEGO : BORDA_COMUM), ...preenchimento }
}

function preencher(setor: SetorProps, { modo, faixas }: Contexto): PathOptions {
  if (modo.tipo === 'plano') {
    const cor = modo.corPorSetor.get(setor.cd_setor)
    return cor ? { fillColor: cor, fillOpacity: OPACIDADE } : ESMAECIDO
  }
  if (modo.tipo === 'cegos' && !setor.ponto_cego) return ESMAECIDO
  return { fillColor: corPrioridade(setor.prioridade, faixas), fillOpacity: OPACIDADE }
}
