import type { Coordenada } from '../agente/geo'
import type { SetoresCollection } from '../api/types'
import { dentroDeBirigui } from './birigui'
import { ID_CARTAO_ESCOLHA } from './CartaoEscolha'

export type BotaoConfirmarProps = {
  ponto: Coordenada | null
  setores: SetoresCollection | null
  aoConfirmar: (ponto: Coordenada) => void
}

/**
 * Botão principal da escolha. Fica desativado sem ponto (dizendo o que fazer) e fora de Birigui.
 *
 * Exemplo: `<BotaoConfirmar ponto={marcado} setores={setores} aoConfirmar={confirmar} />`
 */
export function BotaoConfirmar({ ponto, setores, aoConfirmar }: BotaoConfirmarProps) {
  const dentro = ponto !== null && dentroDeBirigui(setores, ponto)
  return (
    <button
      type="button"
      className="botao-principal"
      disabled={!dentro}
      aria-describedby={ponto && !dentro ? ID_CARTAO_ESCOLHA : undefined}
      onClick={() => ponto && aoConfirmar(ponto)}
    >
      {ponto ? 'Confirmar este local' : 'Toque no mapa para marcar o local'}
    </button>
  )
}
