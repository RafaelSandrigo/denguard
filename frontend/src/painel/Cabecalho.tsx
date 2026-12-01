// As três telas do app; o caminho é o mesmo que o main.tsx usa para escolher a tela.
const TELAS = [
  { caminho: '/', nome: 'Painel' },
  { caminho: '/agente', nome: 'Visita de campo' },
  { caminho: '/denuncia', nome: 'Denúncia' },
]

/**
 * Topo do painel: marca, atalhos para as outras telas, data de referência dos dados e o aviso
 * de que as visitas de campo são simuladas.
 *
 * Exemplo: `<Cabecalho dataReferencia="2026-11-29T18:00:00Z" />`
 */
export function Cabecalho({ dataReferencia }: { dataReferencia: string | null }) {
  return (
    <header className="cabecalho">
      <Marca subtitulo="Painel da vigilância · Birigui (SP)" />
      <NavegacaoTelas atual="/" />
      <div className="cabecalho__situacao">
        {dataReferencia && (
          <span className="cabecalho__referencia">
            Referência {formatarDataHora(dataReferencia)}
          </span>
        )}
        <span className="selo-simulado">Dados de campo simulados para demonstração</span>
      </div>
    </header>
  )
}

/**
 * Escudo do Denguard com o nome e um subtítulo; o nome é o título principal da tela.
 *
 * Exemplo: `<Marca subtitulo="Visita de campo" />`
 */
export function Marca({ subtitulo }: { subtitulo: string }) {
  return (
    <div className="marca">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <path
          d="M20 3 L35 9 V20 C35 29 28 35 20 37 C12 35 5 29 5 20 V9 Z"
          fill="none"
          stroke="#7FD9C4"
          strokeWidth="2.2"
        />
        <circle cx="20" cy="20" r="5" fill="#F0A050" />
        <path d="M20 11 V15 M20 25 V29 M11 20 H15 M25 20 H29" stroke="#7FD9C4" strokeWidth="2" />
      </svg>
      <div className="marca__texto">
        <h1>Denguard</h1>
        <span>{subtitulo}</span>
      </div>
    </div>
  )
}

// O ?mock da URL acompanha a navegação: na gravação, todas as telas continuam no plano B.
function NavegacaoTelas({ atual }: { atual: string }) {
  const busca = window.location.search
  return (
    <nav className="telas" aria-label="Telas">
      {TELAS.map(({ caminho, nome }) => (
        <a
          key={caminho}
          href={`${caminho}${busca}`}
          className={caminho === atual ? 'telas__item telas__item--atual' : 'telas__item'}
          aria-current={caminho === atual ? 'page' : undefined}
        >
          {nome}
        </a>
      ))}
    </nav>
  )
}

function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })
}
