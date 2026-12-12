import { linkDaTela } from './linkDaTela'

type AtalhosProps = { busca: string }

/**
 * Atalhos do gestor, em nova aba: a página pública do projeto, a tela do agente, para abrir ou
 * mandar à equipe, e a de denúncia, para divulgar à população. As telas de campo não têm atalhos:
 * o morador não deve cair no painel interno, e o agente em campo não precisa dele.
 *
 * Exemplo: `<Atalhos busca={window.location.search} />`
 */
export function Atalhos({ busca }: AtalhosProps) {
  return (
    <nav className="atalhos" aria-label="Outras telas">
      <a href={linkDaTela('/', busca)} target="_blank" rel="noreferrer">
        Sobre o projeto ↗
      </a>
      <a href={linkDaTela('/agente', busca)} target="_blank" rel="noreferrer">
        Tela do agente ↗
      </a>
      <a href={linkDaTela('/denuncia', busca)} target="_blank" rel="noreferrer">
        Página de denúncia ↗
      </a>
    </nav>
  )
}
