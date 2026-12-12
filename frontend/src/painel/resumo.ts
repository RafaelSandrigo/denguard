import type { DenunciaProps, PlanoSemana, SetorProps } from '../api/types'
import { corEquipe, type FaixaPrioridade, indiceFaixa } from './cores'
import { COMPONENTES, componentePrincipal } from './diagnostico'
import { localDoSetor, type SetoresPorCodigo } from './itens'
import { formatarPercentual } from './setor'

export type Fato = { valor: string; rotulo: string }
export type BarraResumo = { chave: string; rotulo: string; quantidade: number; cor: string }
export type Resumo = {
  titulo: string | null
  fatos: Fato[]
  tituloBarras: string
  barras: BarraResumo[]
}

// Recorte do topo do ranking usado nos resumos.
const TOPO_DO_RANKING = 50
const SETORES_COM_MAIS_DENUNCIAS = 5
const DIAS_RECENTES = 7
const DIA_MS = 24 * 60 * 60 * 1000
const NOMES_FAIXA = ['Muito baixa', 'Baixa', 'Média', 'Alta', 'Muito alta']

const somar = (setores: SetorProps[], campo: (setor: SetorProps) => number) =>
  setores.reduce((soma, setor) => soma + campo(setor), 0)
const fato = (quantidade: number, rotulo: string): Fato => ({
  valor: quantidade.toLocaleString('pt-BR'),
  rotulo,
})

/**
 * Parte dos domicílios da cidade vistoriada em 30 dias. É a média ponderada pelos domicílios:
 * a média simples daria a um setor de 20 casas o mesmo peso de um de 400.
 *
 * Exemplo: `coberturaDaCidade(setores)` devolve `0.12`
 */
export function coberturaDaCidade(setores: SetorProps[]): number {
  const domicilios = somar(setores, (setor) => setor.domicilios)
  if (domicilios === 0) return 0
  return somar(setores, (setor) => setor.imoveis_trabalhados_30d) / domicilios
}

/**
 * Resumo da visão geral: a cidade em três números e o que mais puxa a nota no topo do ranking.
 *
 * Exemplo: `resumoGeral(setores).barras[0].rotulo` devolve `'Risco estrutural'`
 */
export function resumoGeral(setores: SetorProps[]): Resumo {
  const topo = setores.filter(({ ranking }) => ranking <= TOPO_DO_RANKING)
  return {
    titulo: null,
    fatos: [
      fato(setores.filter(({ ponto_cego }) => ponto_cego).length, 'pontos cegos'),
      { valor: formatarPercentual(coberturaDaCidade(setores)), rotulo: 'vistoriado em 30 dias' },
      fato(
        somar(setores, (setor) => setor.pe_vencidos),
        'PEs com vistoria vencida',
      ),
    ],
    tituloBarras: `O que mais pesa nos ${topo.length} primeiros`,
    barras: COMPONENTES.map((componente) => ({
      chave: componente.chave,
      rotulo: componente.nome,
      quantidade: topo.filter((setor) => componentePrincipal(setor) === componente).length,
      cor: componente.cor,
    })),
  }
}

/**
 * Resumo do filtro de pontos cegos, com quantos há em cada faixa de prioridade.
 *
 * Exemplo: `resumoCegos(setores, faixas).fatos[0].valor` devolve `'28'`
 */
export function resumoCegos(setores: SetorProps[], faixas: FaixaPrioridade[]): Resumo {
  const cegos = setores.filter(({ ponto_cego }) => ponto_cego)
  const barras = faixas.map(({ cor }, indice) => ({
    chave: cor,
    rotulo: NOMES_FAIXA[indice],
    quantidade: cegos.filter(({ prioridade }) => indiceFaixa(prioridade, faixas) === indice).length,
    cor,
  }))
  return {
    titulo: null,
    fatos: [
      fato(cegos.length, 'setores quase sem vistoria'),
      fato(
        somar(cegos, (setor) => setor.domicilios),
        'domicílios neles',
      ),
      fato(
        somar(cegos, (setor) => setor.pe_vencidos),
        'PEs vencidos neles',
      ),
    ],
    tituloBarras: 'Pontos cegos por prioridade',
    barras: barras.filter(({ quantidade }) => quantidade > 0).reverse(),
  }
}

/**
 * Resumo das denúncias pendentes e os setores que mais concentram. Sem agrupar por assunto:
 * a API não tem tipo de denúncia, e adivinhar pela descrição seria inventar dado.
 *
 * Exemplo: `resumoDenuncias(denuncias, setoresPorCodigo, setores.data_referencia)`
 */
export function resumoDenuncias(
  denuncias: DenunciaProps[],
  setores: SetoresPorCodigo,
  dataReferencia: string,
): Resumo {
  const inicio = new Date(dataReferencia).getTime() - DIAS_RECENTES * DIA_MS
  const recentes = denuncias.filter(({ criado_em }) => new Date(criado_em).getTime() >= inicio)
  const noTopo = denuncias.filter(({ cd_setor }) => {
    const setor = cd_setor ? setores.get(cd_setor) : undefined
    return setor !== undefined && setor.ranking <= TOPO_DO_RANKING
  })
  return {
    titulo: 'Resumo das denúncias',
    fatos: [
      fato(recentes.length, `nos últimos ${DIAS_RECENTES} dias`),
      fato(denuncias.filter(({ tem_foto }) => tem_foto).length, 'com foto'),
      fato(noTopo.length, `em setores do top ${TOPO_DO_RANKING}`),
    ],
    tituloBarras: 'Setores com mais denúncias pendentes',
    barras: setoresComMaisDenuncias(denuncias, setores),
  }
}

function setoresComMaisDenuncias(
  denuncias: DenunciaProps[],
  setores: SetoresPorCodigo,
): BarraResumo[] {
  const contagem = new Map<string, number>()
  for (const { cd_setor } of denuncias) {
    if (cd_setor) contagem.set(cd_setor, (contagem.get(cd_setor) ?? 0) + 1)
  }
  const escolhidos = [...contagem]
    .flatMap(([codigo, quantidade]) => {
      const setor = setores.get(codigo)
      return setor ? [{ setor, quantidade }] : []
    })
    .toSorted((a, b) => b.quantidade - a.quantidade || a.setor.ranking - b.setor.ranking)
    .slice(0, SETORES_COM_MAIS_DENUNCIAS)
  const repetido = (bairro: string) =>
    escolhidos.filter(({ setor }) => setor.bairro === bairro).length > 1
  return escolhidos.map(({ setor, quantidade }) => ({
    chave: setor.cd_setor,
    rotulo: repetido(setor.bairro) ? `${setor.bairro} (${localDoSetor(setor)})` : setor.bairro,
    quantidade,
    cor: 'var(--reclameTexto)',
  }))
}

/**
 * Resumo do plano: o tamanho da semana e a carga de cada equipe em domicílios.
 *
 * Exemplo: `resumoDoPlano(plano, setoresPorCodigo).barras[0].rotulo` devolve `'Equipe 1'`
 */
export function resumoDoPlano(plano: PlanoSemana, setores: SetoresPorCodigo): Resumo {
  const doPlano = (paradas: { cd_setor: string }[]) =>
    paradas.flatMap(({ cd_setor }) => setores.get(cd_setor) ?? [])
  const paradas = plano.equipes.flatMap((equipe) => equipe.setores)
  const aVisitar = doPlano(paradas)
  return {
    titulo: null,
    fatos: [
      fato(paradas.length, 'setores na semana'),
      fato(aVisitar.filter(({ ponto_cego }) => ponto_cego).length, 'pontos cegos cobertos'),
      fato(
        somar(aVisitar, (setor) => setor.domicilios),
        'domicílios a visitar',
      ),
    ],
    tituloBarras: 'Domicílios por equipe',
    barras: plano.equipes.map(({ equipe, setores: daEquipe }) => ({
      chave: String(equipe),
      rotulo: `Equipe ${equipe}`,
      quantidade: somar(doPlano(daEquipe), (setor) => setor.domicilios),
      cor: corEquipe(equipe),
    })),
  }
}
