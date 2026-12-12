import type { Dispatch } from 'react'
import type { Alerta, PlanoSemana } from '../api/types'
import type { ConteudoLista } from './conteudoLista'
import type { AcaoPainel, Popup, PopupAberto } from './estadoPainel'
import { DIAS_DE_CHUVA } from './alerta'
import { ListaCompleta, ListaPesVencidos } from './ListaCompleta'
import { PopupAlerta, PopupCasos, PopupChuva } from './Popups'
import { Sobreposicao } from './Sobreposicao'
import type { Fechar } from './useSobreposicao'

type JanelaAbertaProps = {
  aberto: PopupAberto
  alerta: Alerta | null
  conteudo: ConteudoLista | null
  plano: PlanoSemana | null
  primeiroDoRanking: string | null
  despachar: Dispatch<AcaoPainel>
}

const TITULOS: Record<Popup, string> = {
  alerta: 'Alerta InfoDengue',
  casos: 'Casos estimados',
  chuva: 'Chuva prevista',
  lista: 'Lista completa',
  'pes-vencidos': 'Pontos estratégicos vencidos',
}

/**
 * Janela sobre o mapa: um dos popups dos cards ou a lista completa da tela atual.
 *
 * Exemplo: `<JanelaAberta aberto={{ popup: 'casos', origem: card }} alerta={alerta} ... />`
 */
export function JanelaAberta({ aberto, ...janela }: JanelaAbertaProps) {
  const ehLista = aberto.popup === 'lista' || aberto.popup === 'pes-vencidos'
  return (
    <Sobreposicao
      origem={aberto.origem}
      titulo={TITULOS[aberto.popup]}
      variante={ehLista ? 'lista' : 'popup'}
      aoFechar={() => janela.despachar({ tipo: 'fechar' })}
    >
      {(fechar) =>
        ehLista ? (
          <ConteudoDaLista {...janela} popup={aberto.popup} fechar={fechar} />
        ) : (
          <ConteudoDoCard {...janela} popup={aberto.popup} fechar={fechar} />
        )
      }
    </Sobreposicao>
  )
}

type ConteudoProps = Omit<JanelaAbertaProps, 'aberto'> & { popup: Popup; fechar: Fechar }

function ConteudoDaLista({ popup, conteudo, plano, despachar, fechar }: ConteudoProps) {
  if (popup === 'pes-vencidos') {
    return <ListaPesVencidos pontos={plano?.pontos_estrategicos_vencidos ?? []} fechar={fechar} />
  }
  if (!conteudo?.itens) return null
  return (
    <ListaCompleta
      titulo={conteudo.titulo}
      subtitulo={conteudo.subtitulo}
      itens={conteudo.itens}
      fechar={fechar}
      aoSelecionar={(cdSetor) => despachar({ tipo: 'selecionar', cdSetor })}
    />
  )
}

// Cada popup termina num próximo passo: o primeiro do ranking, os pontos cegos ou o plano.
function ConteudoDoCard(props: ConteudoProps) {
  const { popup, alerta, plano, primeiroDoRanking, despachar, fechar } = props
  if (!alerta) return null
  if (popup === 'casos') {
    const verCegos = () => despachar({ tipo: 'verCegos' })
    return <PopupCasos alerta={alerta} aoAgir={verCegos} fechar={fechar} />
  }
  if (popup === 'chuva') {
    const verPlano = () => despachar({ tipo: 'irPara', vista: 'plano' })
    return (
      <PopupChuva alerta={alerta} diasNoGrafico={DIAS_DE_CHUVA} aoAgir={verPlano} fechar={fechar} />
    )
  }
  const abrirPrimeiro = () => {
    if (primeiroDoRanking) despachar({ tipo: 'verNaVisaoGeral', cdSetor: primeiroDoRanking })
  }
  return (
    <PopupAlerta
      alerta={alerta}
      setoresPrioritarios={plano && plano.equipes.flatMap(({ setores }) => setores).length}
      aoAgir={abrirPrimeiro}
      fechar={fechar}
    />
  )
}
