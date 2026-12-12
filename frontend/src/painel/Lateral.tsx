import type { ReactNode } from 'react'
import type { PlanoSemana, PontosEstrategicosCollection } from '../api/types'
import { BlocoResumo } from './BlocoResumo'
import type { ConteudoLista } from './conteudoLista'
import { ControlesPlano } from './ControlesPlano'
import { ExportarPlano } from './ExportarPlano'
import type { Popup } from './estadoPainel'
import { Icone } from './Icone'
import './lateral.css'
import './lista.css'
import './plano.css'
import './resumo.css'
import { ListaAjustada } from './ListaAjustada'
import { classeUrgencia, resumoPlano } from './plano'
import { pluralizar } from './setor'
import type { EstadoPlano } from './usePlanoSemana'

type LateralProps = {
  conteudo: ConteudoLista
  // Preenchido só na tela do plano.
  plano: EstadoPlano | null
  pontos: PontosEstrategicosCollection | null
  aoAbrir: (popup: Popup, origem: HTMLElement) => void
  aoSelecionar: (cdSetor: string) => void
  aoPassar: (cdSetor: string | null) => void
}

/**
 * Coluna da direita sem setor escolhido: a lista da tela atual e o resumo dela. Na tela do plano,
 * traz antes os controles de equipes e a urgência da semana.
 *
 * Exemplo: `<Lateral conteudo={montarConteudo('geral', false, dados)} plano={null} ... />`
 */
export function Lateral({
  conteudo,
  plano,
  pontos,
  aoAbrir,
  aoSelecionar,
  aoPassar,
}: LateralProps) {
  const { titulo, subtitulo, itens, verTodas, resumo } = conteudo
  // Enquanto o novo plano não chega, os números na tela ainda são do pedido anterior.
  const desatualizado = plano?.carregando ?? false
  return (
    <section className="lateral__bloco" aria-label={titulo}>
      <header className="lateral__cabecalho">
        <h2>{titulo}</h2>
        <p className="lateral__subtitulo">{desatualizado ? 'Montando o plano…' : subtitulo}</p>
      </header>
      {plano && <ControlesPlano parametros={plano.parametros} aoMudar={plano.aoMudar} />}
      {plano?.erro ? (
        <p className="painel__aviso">Falha ao gerar o plano: {plano.erro}</p>
      ) : (
        <>
          {plano?.plano && !desatualizado && (
            <>
              <SituacaoDoPlano
                plano={plano.plano}
                aoVerPes={(origem) => aoAbrir('pes-vencidos', origem)}
              />
              <ExportarPlano plano={plano.plano} pontos={pontos} />
            </>
          )}
          <ListaAjustada
            itens={plano?.carregando ? null : itens}
            verTodas={verTodas}
            aoVerTodas={(origem) => aoAbrir('lista', origem)}
            aoSelecionar={aoSelecionar}
            aoPassar={aoPassar}
          />
        </>
      )}
      {resumo && (
        <div className={desatualizado ? 'lateral__desatualizado' : 'lateral__rodape'}>
          <BlocoResumo resumo={resumo} emDuasColunas={plano !== null} />
        </div>
      )}
    </section>
  )
}

type SituacaoDoPlanoProps = { plano: PlanoSemana; aoVerPes: (origem: HTMLElement) => void }

function SituacaoDoPlano({ plano, aoVerPes }: SituacaoDoPlanoProps): ReactNode {
  const vencidos = plano.pontos_estrategicos_vencidos.length
  return (
    <div className="situacao">
      <p className={classeUrgencia(plano)}>{resumoPlano(plano)}</p>
      {vencidos > 0 && (
        <button
          type="button"
          className="situacao__pes"
          aria-haspopup="dialog"
          onClick={(evento) => aoVerPes(evento.currentTarget)}
        >
          <b className="pe pe--vencido" />
          {pluralizar(vencidos, 'ponto estratégico vencido', 'pontos estratégicos vencidos')}
          <Icone nome="seta" tamanho={14} />
        </button>
      )}
    </div>
  )
}
