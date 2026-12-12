import { Logo } from '../marca/Logo'
import type { Tema } from '../tema/tema'
import type { Vista } from './estadoPainel'
import { Icone, type NomeIcone } from './Icone'
import { linkDaTela } from './linkDaTela'

const ITENS: { vista: Vista; rotulo: string; icone: NomeIcone }[] = [
  { vista: 'geral', rotulo: 'Visão geral', icone: 'mapa' },
  { vista: 'plano', rotulo: 'Plano', icone: 'rota' },
  { vista: 'denuncias', rotulo: 'Denúncias', icone: 'alerta' },
]

type NavegacaoProps = {
  vista: Vista
  aoIrPara: (vista: Vista) => void
  busca: string
  tema: Tema
  aoAlternarTema: () => void
}

/**
 * Barra lateral: as três telas do painel, os atalhos para as outras telas e o tema.
 *
 * Exemplo: `<Navegacao vista="geral" aoIrPara={ir} busca={location.search} tema={tema} aoAlternarTema={alternar} />`
 */
export function Navegacao({ vista, aoIrPara, busca, tema, aoAlternarTema }: NavegacaoProps) {
  const rotuloTema = tema === 'escuro' ? 'Usar modo claro' : 'Usar modo escuro'
  return (
    <div className="barra">
      <div className="barra__marca">
        <Logo tamanho={48} />
        <strong>DENGUARD</strong>
      </div>
      <nav className="barra__itens" aria-label="Telas do painel">
        {ITENS.map((item) => (
          <button
            key={item.vista}
            type="button"
            className="barra__item"
            aria-current={item.vista === vista ? 'page' : undefined}
            onClick={() => aoIrPara(item.vista)}
          >
            <Icone nome={item.icone} />
            {item.rotulo}
          </button>
        ))}
      </nav>
      <hr className="barra__divisor" />
      <Atalhos busca={busca} />
      <button
        type="button"
        className="barra__tema"
        onClick={aoAlternarTema}
        aria-label={rotuloTema}
        title={rotuloTema}
      >
        <Icone nome={tema === 'escuro' ? 'sol' : 'lua'} tamanho={20} />
      </button>
    </div>
  )
}

// Atalhos do gestor, em nova aba: a tela do agente, para abrir ou mandar à equipe, a de denúncia,
// para divulgar à população, e a página pública do projeto. As telas de campo não têm atalhos: o
// morador não deve cair no painel interno, e o agente em campo não precisa dele.
function Atalhos({ busca }: { busca: string }) {
  return (
    <nav className="barra__itens" aria-label="Outras telas">
      <a
        className="barra__item"
        href={linkDaTela('/agente', busca)}
        target="_blank"
        rel="noreferrer"
        title="Abrir a tela do agente em outra aba"
      >
        <Icone nome="celular" />
        Agente
      </a>
      <a
        className="barra__item"
        href={linkDaTela('/denuncia', busca)}
        target="_blank"
        rel="noreferrer"
        title="Abrir a página de denúncia em outra aba"
      >
        <Icone nome="megafone" />
        Morador
      </a>
      <a
        className="barra__item"
        href={linkDaTela('/', busca)}
        target="_blank"
        rel="noreferrer"
        title="Abrir a página do projeto em outra aba"
      >
        <Icone nome="info" />
        Sobre
      </a>
    </nav>
  )
}
