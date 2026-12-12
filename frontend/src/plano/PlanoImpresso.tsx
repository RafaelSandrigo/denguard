import type { PlanoSemana, SetorDoPlano } from '../api/types'
import { pluralizar } from '../painel/setor'
import {
  formatarData,
  formatarPrioridade,
  textoAConfirmar,
  textoAlerta,
  textoDiasSemVistoria,
  textoUrgencia,
} from './formatos'
import { pontosDaEquipe, setoresDaEquipe, type PontoVencido } from './pontosDoPlano'
import type { DadosImpressao } from './impressao'

/**
 * Versão do plano da semana para imprimir em A4: capa com o resumo da semana e uma página por
 * equipe, com checklist para preencher à mão.
 *
 * Exemplo: `<PlanoImpresso plano={plano} pontos={cruzarPontosVencidos(plano, pontos)} />`
 */
export function PlanoImpresso({ plano, pontos }: DadosImpressao) {
  return (
    <div className="impressao">
      <Capa plano={plano} aConfirmar={pontos.aConfirmar} />
      {plano.equipes.map(({ equipe }) => (
        <PaginaEquipe
          key={equipe}
          equipe={equipe}
          setores={setoresDaEquipe(plano, equipe)}
          pontos={pontosDaEquipe(plano, equipe, pontos.localizados)}
        />
      ))}
      <footer className="impressao__rodape">
        Denguard | dados de campo simulados para demonstração
      </footer>
    </div>
  )
}

function Capa({ plano, aConfirmar }: { plano: PlanoSemana; aConfirmar: number }) {
  const linhas: [string, string][] = [
    ['Data', formatarData(plano.data_referencia)],
    ['Alerta da cidade', textoAlerta(plano)],
    ['Urgência', textoUrgencia(plano)],
    ['Equipes', pluralizar(plano.equipes.length, 'equipe', 'equipes')],
    ['Denúncias pendentes', String(plano.denuncias_pendentes)],
  ]
  return (
    <section className="impressao__capa">
      <h1>Denguard | Plano da semana</h1>
      <p className="impressao__municipio">Birigui (SP)</p>
      <dl className="impressao__resumo">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      {aConfirmar > 0 && <p>{textoAConfirmar(aConfirmar)}.</p>}
    </section>
  )
}

type PaginaEquipeProps = { equipe: number; setores: SetorDoPlano[]; pontos: PontoVencido[] }

function PaginaEquipe({ equipe, setores, pontos }: PaginaEquipeProps) {
  return (
    <section className="impressao__equipe" aria-label={`Equipe ${equipe}`}>
      <h2>Equipe {equipe}</h2>
      <TabelaSetores setores={setores} />
      {pontos.length > 0 && <ListaPontos pontos={pontos} />}
      <div className="impressao__assinatura">
        <p>Responsável: ________________________________</p>
        <p>Data: ____/____/________</p>
      </div>
    </section>
  )
}

function TabelaSetores({ setores }: { setores: SetorDoPlano[] }) {
  return (
    <table className="impressao__tabela">
      <thead>
        <tr>
          <th>Ordem</th>
          <th>Setor</th>
          <th>Prioridade</th>
          <th>Motivos</th>
          <th>Visitado ( )</th>
          <th>Foco encontrado ( )</th>
        </tr>
      </thead>
      <tbody>
        {setores.map((setor, indice) => (
          <tr key={setor.cd_setor}>
            <td>{indice + 1}</td>
            <td>{setor.rotulo}</td>
            <td>{formatarPrioridade(setor.prioridade)}</td>
            <td>{setor.motivos.join('; ')}</td>
            <td>( )</td>
            <td>( )</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ListaPontos({ pontos }: { pontos: PontoVencido[] }) {
  return (
    <>
      <h3>Pontos estratégicos com vistoria vencida</h3>
      <ul className="impressao__pontos">
        {pontos.map(({ id, nome, endereco, diasSemVistoria }) => (
          <li key={id}>
            {endereco ? `${nome}, ${endereco}` : nome} ({textoDiasSemVistoria(diasSemVistoria)})
          </li>
        ))}
      </ul>
    </>
  )
}
