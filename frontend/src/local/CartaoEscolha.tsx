import { type Coordenada, setorDoPonto } from '../agente/geo'
import type { SetoresCollection } from '../api/types'
import { separarRotulo } from '../painel/setor'
import { dentroDeBirigui } from './birigui'

export const ID_CARTAO_ESCOLHA = 'cartao-escolha'

type CartaoEscolhaProps = { ponto: Coordenada | null; setores: SetoresCollection | null }

/**
 * Diz em que setor o ponto marcado caiu (o mesmo nome do painel) ou avisa que está fora da cidade.
 *
 * Exemplo: `<CartaoEscolha ponto={marcado} setores={setores} />`
 */
export function CartaoEscolha({ ponto, setores }: CartaoEscolhaProps) {
  // A caixa existe mesmo sem ponto, para o leitor de tela anunciar quando o texto aparecer.
  return (
    <div id={ID_CARTAO_ESCOLHA} className="cartao-escolha" role="status">
      {ponto && <Escolhido ponto={ponto} setores={setores} />}
    </div>
  )
}

function Escolhido({ ponto, setores }: { ponto: Coordenada; setores: SetoresCollection | null }) {
  if (!dentroDeBirigui(setores, ponto)) {
    return <p className="cartao-escolha__fora">Esse ponto está fora de Birigui</p>
  }
  const setor = setores && setorDoPonto(setores, ponto)
  if (!setor) {
    return (
      <p>
        Local escolhido: <strong>ponto marcado no mapa</strong>
        <small>O nome do setor não está disponível agora.</small>
      </p>
    )
  }
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <p>
      Local escolhido: <strong>{titulo}</strong>
      {complemento && <small>{complemento}</small>}
    </p>
  )
}
