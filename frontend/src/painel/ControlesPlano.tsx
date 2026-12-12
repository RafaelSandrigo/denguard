import type { ParametrosPlano } from './usePlanoSemana'

// O GET /plano-semana aceita até 10 de cada; o painel para antes porque há 6 cores de equipe e
// mais de 8 setores não cabem na semana de uma equipe.
const MAXIMO_EQUIPES = 6
const MAXIMO_SETORES = 8

type ControlesPlanoProps = {
  parametros: ParametrosPlano
  aoMudar: (parametros: ParametrosPlano) => void
}

/**
 * Quantas equipes há na semana e quantos setores cada uma cobre, em botões de − e +.
 *
 * Exemplo: `<ControlesPlano parametros={{ equipes: 4, setoresPorEquipe: 4 }} aoMudar={mudar} />`
 */
export function ControlesPlano({ parametros, aoMudar }: ControlesPlanoProps) {
  return (
    <div className="controles">
      <Controle
        rotulo="Equipes"
        dica="disponíveis na semana"
        valor={parametros.equipes}
        maximo={MAXIMO_EQUIPES}
        aoMudar={(equipes) => aoMudar({ ...parametros, equipes })}
      />
      <Controle
        rotulo="Setores por equipe"
        dica="quanto cada uma cobre"
        valor={parametros.setoresPorEquipe}
        maximo={MAXIMO_SETORES}
        aoMudar={(setoresPorEquipe) => aoMudar({ ...parametros, setoresPorEquipe })}
      />
    </div>
  )
}

type ControleProps = {
  rotulo: string
  dica: string
  valor: number
  maximo: number
  aoMudar: (valor: number) => void
}

function Controle({ rotulo, dica, valor, maximo, aoMudar }: ControleProps) {
  const minusculo = rotulo.toLowerCase()
  return (
    <div className="controle" role="group" aria-label={`${rotulo}: ${dica}`} title={dica}>
      <span className="controle__rotulo">{rotulo}</span>
      <div className="controle__botoes">
        <button
          type="button"
          aria-label={`Diminuir ${minusculo}`}
          disabled={valor <= 1}
          onClick={() => aoMudar(valor - 1)}
        >
          −
        </button>
        <output>{valor}</output>
        <button
          type="button"
          aria-label={`Aumentar ${minusculo}`}
          disabled={valor >= maximo}
          onClick={() => aoMudar(valor + 1)}
        >
          +
        </button>
      </div>
    </div>
  )
}
