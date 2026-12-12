import type { RespostaVisita } from '../api/agenteApi'
import type { SetorProps } from '../api/types'
import { formatarIndice, separarRotulo } from '../painel/setor'
import { resumirVisita } from './opcoes'
import { SeloOk } from './SeloOk'
import type { Visita } from './visita'

// O que a confirmação mostra: a resposta da API, o que foi registrado e a posição de antes.
export type Registro = {
  resposta: RespostaVisita
  visita: Visita
  posicaoAnterior: number | null
}

type ResultadoProps = { registro: Registro; setor: SetorProps | null; aoNovaVisita: () => void }

/**
 * Confirmação da visita: o que foi registrado e onde o setor ficou no ranking.
 *
 * Exemplo: `<Resultado registro={registro} setor={setor} aoNovaVisita={limpar} />`
 */
export function Resultado({ registro, setor, aoNovaVisita }: ResultadoProps) {
  const { resposta, visita, posicaoAnterior } = registro
  const nome = setor ? separarRotulo(setor.rotulo).titulo : `O setor ${resposta.cd_setor}`
  const mudou = posicaoAnterior !== null && posicaoAnterior !== resposta.setor.ranking
  return (
    <>
      <section className="cartao cartao--sucesso" role="status">
        <SeloOk />
        <h2>Visita registrada ✓</h2>
        <p>{resumirVisita(visita)}</p>
        <p className="cartao__destaque">
          {nome} agora está em {resposta.setor.ranking}º lugar no ranking
        </p>
        {mudou && (
          <p className="posicoes" aria-hidden="true">
            <s>{posicaoAnterior}º</s> → <strong>{resposta.setor.ranking}º</strong>
          </p>
        )}
        <p>Prioridade {formatarIndice(resposta.setor.prioridade)}</p>
      </section>
      <button type="button" className="botao-contorno" onClick={aoNovaVisita}>
        Registrar outra visita
      </button>
    </>
  )
}
