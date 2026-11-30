export type Opcao<T> = { valor: T; texto: string; detalhe?: string }

type EscolhaProps<T> = {
  rotulo: string
  opcoes: Opcao<T>[]
  valor: T | null
  aoEscolher: (valor: T) => void
}

/**
 * Grupo de botões grandes (um toque, sem select) para o agente usar com luva ou na rua.
 *
 * Exemplo: `<Escolha rotulo="Encontrou foco?" opcoes={SIM_NAO} valor={temFoco} aoEscolher={setTemFoco} />`
 */
export function Escolha<T extends string | number | boolean>({
  rotulo,
  opcoes,
  valor,
  aoEscolher,
}: EscolhaProps<T>) {
  return (
    <fieldset className="escolha">
      <legend>{rotulo}</legend>
      <div className="escolha__opcoes">
        {opcoes.map((opcao) => (
          <button
            key={String(opcao.valor)}
            type="button"
            className={
              opcao.valor === valor ? 'escolha__botao escolha__botao--ativo' : 'escolha__botao'
            }
            aria-pressed={opcao.valor === valor}
            onClick={() => aoEscolher(opcao.valor)}
          >
            {opcao.texto}
            {opcao.detalhe && <small>{opcao.detalhe}</small>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
