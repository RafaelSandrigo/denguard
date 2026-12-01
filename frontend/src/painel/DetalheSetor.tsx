import type { SetorProps } from '../api/types'
import { type FaixaPrioridade, faixaPrioridade } from './cores'
import { acoesSugeridas, COMPONENTES } from './diagnostico'
import { formatarIndice, formatarPercentual, separarRotulo } from './setor'

// Sem escala carregada, o selo da prioridade fica no tom escuro do card.
const SELO_SEM_ESCALA = { cor: '#0E1C20', texto: '#F4F7F6' }

type DetalheSetorProps = {
  setor: SetorProps
  faixas: FaixaPrioridade[] | null
  aoFechar: () => void
}

/**
 * Detalhe do setor clicado: por que ele tem essa prioridade e o que a equipe deve fazer.
 *
 * Exemplo: `<DetalheSetor setor={setor} faixas={faixas} aoFechar={() => setSelecionado(null)} />`
 */
export function DetalheSetor({ setor, faixas, aoFechar }: DetalheSetorProps) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <section className="detalhe" aria-label={`Detalhe do setor ${titulo}`}>
      <header className="detalhe__cabecalho">
        <div className="detalhe__titulo">
          <span className="rotulo-maiusculo">Setor selecionado</span>
          <h2>{titulo}</h2>
          <p>{complemento ?? `Setor ${setor.cd_setor}`}</p>
        </div>
        <SeloPrioridade setor={setor} faixas={faixas} />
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
      <Motivos motivos={setor.motivos} />
      <div className="detalhe__acao">
        <h3 className="rotulo-maiusculo">Ação sugerida</h3>
        <ul>
          {acoesSugeridas(setor).map((acao) => (
            <li key={acao}>{acao}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function SeloPrioridade({ setor, faixas }: Omit<DetalheSetorProps, 'aoFechar'>) {
  const { cor, texto } = faixas ? faixaPrioridade(setor.prioridade, faixas) : SELO_SEM_ESCALA
  return (
    <p className="detalhe__selo" style={{ background: cor, color: texto }}>
      <strong>{formatarIndice(setor.prioridade)}</strong>
      <span>prioridade · {setor.ranking}º</span>
    </p>
  )
}

function ResumoSetor({ setor }: { setor: SetorProps }) {
  return (
    <dl className="detalhe__resumo">
      <div>
        <dt>Vistoriados (30 dias)</dt>
        <dd>{formatarPercentual(setor.cobertura_30d)}</dd>
      </div>
      <div>
        <dt>Domicílios</dt>
        <dd>{setor.domicilios.toLocaleString('pt-BR')}</dd>
      </div>
    </dl>
  )
}

function BarrasComponentes({ setor }: { setor: SetorProps }) {
  return (
    <div className="componentes">
      {COMPONENTES.map(({ chave, nome, peso }) => (
        <div key={chave} className="componente">
          <span>
            {nome} <small>· peso {formatarPercentual(peso)}</small>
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

function Motivos({ motivos }: { motivos: string[] }) {
  return (
    <div className="detalhe__motivos">
      <h3>Por que este setor</h3>
      {motivos.length === 0 ? (
        <p>Nenhum componente acima de 0,6.</p>
      ) : (
        <ul className="chips-motivo">
          {motivos.map((motivo) => (
            <li key={motivo}>{motivo}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
