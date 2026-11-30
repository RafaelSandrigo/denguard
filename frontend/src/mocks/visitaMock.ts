import type { RespostaVisita } from '../api/agenteApi'
import { HttpRequestError } from '../api/httpClient'
import type { SetoresCollection, SetorProps } from '../api/types'
import { setorDoPonto } from '../agente/geo'

/**
 * Imita o POST /visitas: acha o setor pelo ponto (422 fora dos setores, como no contrato),
 * soma um imóvel trabalhado e recalcula prioridade e ranking com a fórmula da view.
 *
 * Exemplo: `registrarVisitaMock(setores, form, 1).setor.ranking`
 */
export function registrarVisitaMock(
  setores: SetoresCollection,
  form: FormData,
  id: number,
): RespostaVisita {
  const ponto = { lat: Number(form.get('lat')), lon: Number(form.get('lon')) }
  const setor = setorDoPonto(setores, ponto)
  if (!setor) {
    throw new HttpRequestError(
      '/api/v1/visitas',
      422,
      'POST',
      'A localização está fora dos setores de Birigui.',
    )
  }
  const prioridade = prioridadeAposVisita(setor, form.get('situacao') === 'trabalhado')
  const ranking =
    1 +
    setores.features.filter(
      ({ properties }) =>
        properties.cd_setor !== setor.cd_setor && properties.prioridade > prioridade,
    ).length
  return { id, cd_setor: setor.cd_setor, setor: { ranking, prioridade } }
}

function prioridadeAposVisita(setor: SetorProps, trabalhado: boolean): number {
  const trabalhados = setor.imoveis_trabalhados_30d + (trabalhado ? 1 : 0)
  const cobertura = setor.domicilios === 0 ? 1 : Math.min(trabalhados / setor.domicilios, 1)
  const cSemCobertura = 1 - Math.min(cobertura / 0.5, 1)
  const prioridade =
    0.4 * setor.risco_estrutural + 0.3 * cSemCobertura + 0.2 * setor.c_foco + 0.1 * setor.c_pe
  return Math.round(prioridade * 10000) / 10000
}
