import type { DenunciasCollection, PlanoSemana, SetoresCollection } from '../api/types'
import type { FaixaPrioridade } from './cores'
import type { Vista } from './estadoPainel'
import {
  type ItemDaLista,
  itensDenuncias,
  itensPlano,
  itensRanking,
  type SetoresPorCodigo,
} from './itens'
import { type Resumo, resumoCegos, resumoDenuncias, resumoDoPlano, resumoGeral } from './resumo'
import { pluralizar } from './setor'

// O que a coluna da direita e a lista completa mostram. `itens` nulo = ainda carregando.
export type ConteudoLista = {
  titulo: string
  subtitulo: string
  itens: ItemDaLista[] | null
  verTodas: string
  resumo: Resumo | null
}

export type DadosDoPainel = {
  setores: SetoresCollection
  porCodigo: SetoresPorCodigo
  faixas: FaixaPrioridade[]
  denuncias: DenunciasCollection | null
  plano: PlanoSemana | null
}

/**
 * Lista e resumo da tela atual, a partir do que a API já entregou.
 *
 * Exemplo: `montarConteudo('geral', false, dados).titulo` devolve `'Onde agir primeiro'`
 */
export function montarConteudo(
  vista: Vista,
  soCegos: boolean,
  painel: DadosDoPainel,
): ConteudoLista {
  if (vista === 'plano') return conteudoPlano(painel)
  if (vista === 'denuncias') return conteudoDenuncias(painel)
  return soCegos ? conteudoCegos(painel) : conteudoRanking(painel)
}

function conteudoRanking({ setores, faixas }: DadosDoPainel): ConteudoLista {
  const todos = setores.features.map(({ properties }) => properties)
  return {
    titulo: 'Onde agir primeiro',
    subtitulo: 'Do setor mais ao menos prioritário · clique para abrir',
    itens: itensRanking(todos, faixas),
    verTodas: `Ver o ranking completo (${todos.length})`,
    resumo: resumoGeral(todos),
  }
}

function conteudoCegos({ setores, faixas }: DadosDoPainel): ConteudoLista {
  const todos = setores.features.map(({ properties }) => properties)
  const cegos = todos.filter(({ ponto_cego }) => ponto_cego)
  return {
    titulo: 'Pontos cegos',
    subtitulo: 'Risco alto e menos de 10% vistoriado em 30 dias',
    itens: itensRanking(cegos, faixas),
    verTodas: `Ver todas (${cegos.length})`,
    resumo: resumoCegos(todos, faixas),
  }
}

function conteudoDenuncias({ denuncias, porCodigo, setores }: DadosDoPainel): ConteudoLista {
  const pendentes = denuncias?.features.map(({ properties }) => properties) ?? null
  return {
    titulo: pendentes
      ? pluralizar(pendentes.length, 'denúncia pendente', 'denúncias pendentes')
      : 'Denúncias pendentes',
    subtitulo: 'Mais recentes primeiro · à direita, a posição do setor',
    itens: pendentes && itensDenuncias(pendentes, porCodigo),
    verTodas: `Ver todas (${pendentes?.length ?? 0})`,
    resumo: pendentes && resumoDenuncias(pendentes, porCodigo, setores.data_referencia),
  }
}

function conteudoPlano({ plano, porCodigo }: DadosDoPainel): ConteudoLista {
  const itens = plano && itensPlano(plano, porCodigo)
  return {
    titulo: 'Plano da semana',
    subtitulo: plano
      ? `${pluralizar(itens?.length ?? 0, 'setor', 'setores')} · ${pluralizar(plano.agentes_por_equipe, 'agente', 'agentes')} por equipe`
      : 'Dividindo os setores entre as equipes…',
    itens,
    verTodas: `Ver todas (${itens?.length ?? 0})`,
    resumo: plano && resumoDoPlano(plano, porCodigo),
  }
}
