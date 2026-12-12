import type { DenunciaProps, PlanoSemana, SetorDoPlano, SetorProps } from '../api/types'
import { corEquipe, corPrioridade, type FaixaPrioridade } from './cores'
import { dataDenuncia } from './denuncias'
import { formatarIndice, formatarPercentual, pluralizar, separarRotulo } from './setor'

export type Marca =
  | { tipo: 'posicao'; texto: string; cor: string }
  | { tipo: 'equipe'; texto: string; cor: string }
  | { tipo: 'denuncia' }

// Uma linha das listas da coluna da direita e da lista completa.
export type ItemDaLista = {
  chave: string
  cdSetor: string | null
  marca: Marca
  titulo: string
  etiquetas: string[]
  // O que diferencia itens de mesmo título: rua, código do setor ou número da denúncia.
  local: string
  // Código e número não dizem nada sozinhos: só entram na linha quando há títulos repetidos.
  localSoDesempata: boolean
  valor: string
  // Só aparece na lista completa, onde há espaço.
  detalhe: string | null
}

export type SetoresPorCodigo = ReadonlyMap<string, SetorProps>

/**
 * Setores por código, para achar o bairro e a posição a partir de uma denúncia ou do plano.
 *
 * Exemplo: `indexarSetores(setores).get('350650805000231')?.ranking`
 */
export function indexarSetores(setores: SetorProps[]): SetoresPorCodigo {
  return new Map(setores.map((setor) => [setor.cd_setor, setor]))
}

/**
 * Setores em ordem de ranking, com os motivos resumidos em etiquetas. Serve ao ranking completo
 * e aos pontos cegos.
 *
 * Exemplo: `itensRanking(setores.filter(({ ponto_cego }) => ponto_cego), faixas)`
 */
export function itensRanking(setores: SetorProps[], faixas: FaixaPrioridade[]): ItemDaLista[] {
  return setores
    .toSorted((a, b) => a.ranking - b.ranking)
    .map((setor) => ({
      chave: setor.cd_setor,
      cdSetor: setor.cd_setor,
      marca: {
        tipo: 'posicao',
        texto: `${setor.ranking}º`,
        cor: corPrioridade(setor.prioridade, faixas),
      },
      titulo: separarRotulo(setor.rotulo).titulo,
      etiquetas: etiquetasDoSetor(setor),
      local: localDoSetor(setor),
      localSoDesempata: semRua(setor),
      valor: formatarIndice(setor.prioridade),
      detalhe: [
        `risco ${formatarIndice(setor.risco_estrutural)}`,
        `${formatarPercentual(setor.cobertura_30d)} vistoriado`,
        `${setor.domicilios.toLocaleString('pt-BR')} domicílios`,
      ].join(' · '),
    }))
}

function etiquetasDoSetor(setor: SetorProps): string[] {
  const etiquetas: string[] = []
  if (setor.ponto_cego) etiquetas.push('ponto cego')
  if (setor.foco_estimado) etiquetas.push('foco estimado')
  if (setor.pe_vencidos > 0) {
    etiquetas.push(pluralizar(setor.pe_vencidos, 'PE vencido', 'PEs vencidos'))
  }
  return etiquetas
}

/**
 * O que distingue o setor de outro do mesmo bairro: a rua ou, quando o bairro é um setor só e
 * não tem rua no rótulo, o código.
 *
 * Exemplo: `localDoSetor(setor)` devolve `'Rua Santo Mamprim 3'`
 */
export function localDoSetor({
  rotulo,
  cd_setor,
}: Pick<SetorProps, 'rotulo' | 'cd_setor'>): string {
  return separarRotulo(rotulo).complemento ?? `Setor ${cd_setor}`
}

const semRua = ({ rotulo }: Pick<SetorProps, 'rotulo'>) =>
  separarRotulo(rotulo).complemento === null

/**
 * Denúncias da mais recente para a mais antiga, com o bairro e a posição do setor no ranking.
 *
 * Exemplo: `itensDenuncias(denuncias, indexarSetores(setores))`
 */
export function itensDenuncias(
  denuncias: DenunciaProps[],
  setores: SetoresPorCodigo,
): ItemDaLista[] {
  return denuncias
    .toSorted((a, b) => b.criado_em.localeCompare(a.criado_em) || b.id - a.id)
    .map((denuncia) => {
      const setor = denuncia.cd_setor ? setores.get(denuncia.cd_setor) : undefined
      const etiquetas = [setor?.bairro ?? 'fora dos setores', dataDenuncia(denuncia.criado_em)]
      if (denuncia.tem_foto) etiquetas.push('com foto')
      return {
        chave: String(denuncia.id),
        cdSetor: setor?.cd_setor ?? null,
        marca: { tipo: 'denuncia' },
        titulo: denuncia.descricao,
        etiquetas,
        local: `nº ${denuncia.id}`,
        localSoDesempata: true,
        valor: setor ? `${setor.ranking}º` : '–',
        detalhe: setor ? localDoSetor(setor) : null,
      }
    })
}

/**
 * Setores do plano na ordem da API: equipe por equipe, na sequência das paradas.
 *
 * Exemplo: `itensPlano(plano, indexarSetores(setores))[0].etiquetas[0]` devolve `'Equipe 1 · parada 1'`
 */
export function itensPlano(plano: PlanoSemana, setores: SetoresPorCodigo): ItemDaLista[] {
  return plano.equipes.flatMap(({ equipe, setores: paradas }) =>
    paradas.map((parada, indice) => {
      const cego = setores.get(parada.cd_setor)?.ponto_cego ?? false
      return itemDoPlano(parada, equipe, indice + 1, cego)
    }),
  )
}

function itemDoPlano(
  parada: SetorDoPlano,
  equipe: number,
  numero: number,
  cego: boolean,
): ItemDaLista {
  const etiquetas = [`Equipe ${equipe} · parada ${numero}`]
  if (cego) etiquetas.push('ponto cego')
  return {
    chave: parada.cd_setor,
    cdSetor: parada.cd_setor,
    marca: { tipo: 'equipe', texto: String(equipe), cor: corEquipe(equipe) },
    titulo: separarRotulo(parada.rotulo).titulo,
    etiquetas,
    local: localDoSetor(parada),
    localSoDesempata: semRua(parada),
    valor: formatarIndice(parada.prioridade),
    detalhe: parada.motivos.join(' · ') || 'rotina',
  }
}

/**
 * Linha de baixo de cada item. Quando dois itens da lista têm o mesmo título, o local vem
 * primeiro, para nunca haver duas linhas visualmente iguais.
 *
 * Exemplo: `linhasDeBaixo(itens)[0]` devolve `'Rua Santo Mamprim 3 · ponto cego'`
 */
export function linhasDeBaixo(itens: ItemDaLista[]): string[] {
  const vezes = new Map<string, number>()
  for (const { titulo } of itens) vezes.set(titulo, (vezes.get(titulo) ?? 0) + 1)
  return itens.map(({ titulo, etiquetas, local, localSoDesempata }) => {
    if ((vezes.get(titulo) ?? 0) > 1) return [local, ...etiquetas].join(' · ')
    return (localSoDesempata ? etiquetas : [...etiquetas, local]).join(' · ')
  })
}
