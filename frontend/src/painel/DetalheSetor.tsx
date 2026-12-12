import type { CSSProperties } from 'react'
import type { SetorProps } from '../api/types'
import { BotaoFechar } from './BotaoFechar'
import { type FaixaPrioridade, indiceFaixa, textoSobreFaixa } from './cores'
import { acoesSugeridas, COMPONENTES, contribuicao } from './diagnostico'
import { formatarIndice, formatarPercentual, separarRotulo } from './setor'
// lateral.css primeiro: o detalhe é um bloco da coluna e ajusta o que ela define.
import './lateral.css'
import './detalhe.css'
import './resumo.css'

type DetalheSetorProps = {
  setor: SetorProps
  totalSetores: number
  faixas: FaixaPrioridade[]
  aoFechar: () => void
}

/**
 * Detalhe do setor clicado: por que ele tem essa prioridade e o que a equipe deve fazer.
 *
 * Exemplo: `<DetalheSetor setor={setor} totalSetores={269} faixas={faixas} aoFechar={limpar} />`
 */
export function DetalheSetor({ setor, totalSetores, faixas, aoFechar }: DetalheSetorProps) {
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <section className="lateral__bloco detalhe" aria-label={`Detalhe do setor ${titulo}`}>
      <header className="detalhe__cabecalho">
        <div>
          <p className="detalhe__codigo">SETOR {setor.cd_setor}</p>
          <h2>{titulo}</h2>
          {complemento && <p className="lateral__subtitulo">{complemento}</p>}
        </div>
        <BotaoFechar rotulo="Fechar detalhe" aoFechar={aoFechar} />
      </header>
      <NotaDoSetor setor={setor} totalSetores={totalSetores} faixas={faixas} />
      <Componentes setor={setor} />
      <FatosDoSetor setor={setor} />
      <Motivos motivos={setor.motivos} />
      <div className="detalhe__acao">
        <h3>Ação sugerida</h3>
        <ul>
          {acoesSugeridas(setor).map((acao) => (
            <li key={acao}>{acao}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function NotaDoSetor({ setor, totalSetores, faixas }: Omit<DetalheSetorProps, 'aoFechar'>) {
  const faixa = indiceFaixa(setor.prioridade, faixas)
  return (
    <div className="detalhe__nota">
      <strong style={{ background: faixas[faixa].cor, color: textoSobreFaixa(faixa) }}>
        {formatarIndice(setor.prioridade)}
      </strong>
      <div>
        <p>
          {setor.ranking}º de {totalSetores} na prioridade
        </p>
        {setor.ponto_cego && (
          <p className="lateral__subtitulo">Ponto cego: risco alto e quase sem vistoria</p>
        )}
      </div>
    </div>
  )
}

function Componentes({ setor }: { setor: SetorProps }) {
  return (
    <div>
      <h3>Do que é feita a nota</h3>
      <div className="componentes__barra" aria-hidden="true">
        {COMPONENTES.map((componente) => (
          <span
            key={componente.chave}
            style={{
              width: `${contribuicao(setor, componente) * 100}%`,
              background: componente.cor,
            }}
          />
        ))}
      </div>
      <ul className="componentes">
        {COMPONENTES.map(({ chave, nome, peso, cor }) => (
          <li key={chave} style={{ '--componente': cor } as CSSProperties}>
            <span>
              {nome} <small>· peso {formatarPercentual(peso)}</small>
              {chave === 'c_foco' && setor.foco_estimado && (
                <span className="selo">foco estimado</span>
              )}
            </span>
            <strong>{formatarIndice(setor[chave])}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

function FatosDoSetor({ setor }: { setor: SetorProps }) {
  const fatos: [string, string][] = [
    ['domicílios', setor.domicilios.toLocaleString('pt-BR')],
    ['vistoriado em 30 dias', formatarPercentual(setor.cobertura_30d)],
    ['imóveis com foco', String(setor.imoveis_com_foco_30d)],
    ['pontos estratégicos', String(setor.pe_total)],
    ['PEs vencidos', String(setor.pe_vencidos)],
    ['denúncias pendentes', String(setor.denuncias_pendentes)],
  ]
  return (
    <dl className="detalhe__fatos">
      {fatos.map(([rotulo, valor]) => (
        <div key={rotulo}>
          <dt>{rotulo}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </dl>
  )
}

function Motivos({ motivos }: { motivos: string[] }) {
  return (
    <div className="detalhe__motivos">
      <h3>Por que este setor</h3>
      {motivos.length === 0 && (
        <p className="lateral__subtitulo">Nenhum componente acima de 0,6.</p>
      )}
      <ul>
        {motivos.map((motivo) => (
          <li key={motivo}>{motivo}</li>
        ))}
      </ul>
    </div>
  )
}
