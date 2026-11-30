import type { RespostaDenuncia } from '../api/denunciaApi'
import { HttpRequestError } from '../api/httpClient'
import type { SetoresCollection } from '../api/types'
import { setorDoPonto } from '../agente/geo'

/**
 * Imita o POST /denuncias: acha o setor pelo ponto e responde 422 fora dos setores, como no
 * contrato. Não guarda nada: o painel com mock continua com as denúncias que já tinha.
 *
 * Exemplo: `registrarDenunciaMock(setores, form, 1).cd_setor`
 */
export function registrarDenunciaMock(
  setores: SetoresCollection,
  form: FormData,
  id: number,
): RespostaDenuncia {
  const ponto = { lat: Number(form.get('lat')), lon: Number(form.get('lon')) }
  const setor = setorDoPonto(setores, ponto)
  if (!setor) {
    throw new HttpRequestError(
      '/api/v1/denuncias',
      422,
      'POST',
      'A localização está fora dos setores de Birigui.',
    )
  }
  return { id, cd_setor: setor.cd_setor }
}
