import { linkDaTela } from './linkDaTela'

type AtalhosProps = { busca: string }

/**
 * Atalhos do gestor para as telas de campo, em nova aba: a do agente, para abrir ou mandar à
 * equipe, e a de denúncia, para divulgar à população. Só o painel tem atalhos: o morador não
 * deve cair no painel interno, e o agente em campo não precisa dele.
 *
 * Exemplo: `<Atalhos busca={window.location.search} />`
 */
export function Atalhos({ busca }: AtalhosProps) {
  return (
    <nav className="atalhos" aria-label="Telas de campo">
      <a href={linkDaTela('/agente', busca)} target="_blank" rel="noreferrer">
        Tela do agente ↗
      </a>
      <a href={linkDaTela('/denuncia', busca)} target="_blank" rel="noreferrer">
        Página de denúncia ↗
      </a>
    </nav>
  )
}
