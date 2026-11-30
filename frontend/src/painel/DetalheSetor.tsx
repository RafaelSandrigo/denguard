import type { SetorProps } from '../api/types'
import { acoesSugeridas, COMPONENTES, motivosDoSetor } from './diagnostico'
import { formatarIndice, formatarPercentual, separarRotulo } from './setor'

type DetalheSetorProps = { setor: SetorProps; aoFechar: () => void }

/**
 * Detalhe do setor clicado: por que ele tem essa prioridade e o que a equipe deve fazer.
 *
 * Exemplo: `<DetalheSetor setor={setor} aoFechar={() => setSelecionado(null)} />`
 */
export function DetalheSetor({ setor, aoFechar }: DetalheSetorProps) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <section className="lateral__bloco detalhe" aria-label={`Detalhe do setor ${titulo}`}>
      <header className="detalhe__cabecalho">
        <div>
          <h2>{titulo}</h2>
          <p className="lateral__subtitulo">{complemento ?? `Setor ${setor.cd_setor}`}</p>
        </div>
        <button
          type="button"
          className="botao-fechar"
          onClick={aoFechar}
          aria-label="Fechar detalhe"
        >
          ×
        </button>
      </header>
      <ResumoSetor setor={setor} />
      <BarrasComponentes setor={setor} />
      <Lista
        titulo="Por que este setor"
        itens={motivosDoSetor(setor)}
        vazio="Nenhum componente acima de 0,6."
      />
      <Lista titulo="Ação sugerida" itens={acoesSugeridas(setor)} destaque />
    </section>
  )
}

function ResumoSetor({ setor }: { setor: SetorProps }) {
  return (
    <dl className="detalhe__resumo">
      <dt>Ranking</dt>
      <dd>{setor.ranking}º</dd>
      <dt>Prioridade</dt>
      <dd>{formatarIndice(setor.prioridade)}</dd>
      <dt>Vistoriados (30 dias)</dt>
      <dd>{formatarPercentual(setor.cobertura_30d)}</dd>
      <dt>Domicílios</dt>
      <dd>{setor.domicilios.toLocaleString('pt-BR')}</dd>
    </dl>
  )
}

function BarrasComponentes({ setor }: { setor: SetorProps }) {
  return (
    <div className="componentes">
      {COMPONENTES.map(({ chave, nome, peso }) => (
        <div key={chave} className="componente">
          <span>
            {nome} <small>peso {formatarPercentual(peso)}</small>
            {chave === 'c_foco' && setor.foco_estimado && (
              <span className="selo">foco estimado</span>
            )}
          </span>
          <strong>{formatarIndice(setor[chave])}</strong>
          <i className="componente__trilho">
            <i style={{ width: `${setor[chave] * 100}%` }} />
          </i>
        </div>
      ))}
    </div>
  )
}

type ListaProps = { titulo: string; itens: string[]; vazio?: string; destaque?: boolean }

function Lista({ titulo, itens, vazio, destaque = false }: ListaProps) {
  return (
    <div className={destaque ? 'detalhe__lista detalhe__lista--acao' : 'detalhe__lista'}>
      <h3>{titulo}</h3>
      {itens.length === 0 && vazio && <p className="lateral__subtitulo">{vazio}</p>}
      <ul>
        {itens.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
