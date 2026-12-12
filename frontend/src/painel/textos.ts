import type { DiaPrevisao, NivelAlerta, SetorProps } from '../api/types'
import { formatarDiaMes, formatarNumero, formatarSemana } from './alerta'
import { formatarIndice, pluralizar } from './setor'

// Frases do painel, por regras simples sobre os dados da API. Sem IA e sem número escrito à mão.

// Orientação de cada nível do InfoDengue. Conferir com o plano de contingência oficial do
// município antes de usar fora da demonstração.
export const ORIENTACAO_POR_NIVEL: Record<NivelAlerta, string> = {
  1: 'Transmissão baixa. Rotina de visitas e atenção aos pontos cegos.',
  2: 'Clima favorável ao mosquito. Reforçar pontos estratégicos.',
  3: 'Transmissão sustentada. Intensificar bloqueios e mutirões.',
  4: 'Epidemia. Força-tarefa e comunicação com a população.',
}

// A partir daqui um dia de chuva enche recipientes o bastante para valer o aviso.
const CHUVA_FORTE_MM = 20

// setoresPrioritarios: quantos o plano da semana cobre; null enquanto ele não chega.
type SituacaoAlerta = {
  nivel: NivelAlerta
  rt: number | null
  setoresPrioritarios: number | null
}

/**
 * "O que isso quer dizer" do alerta: o que o nível pede da vigilância nesta semana.
 *
 * Exemplo: `textoAlerta({ nivel: 2, rt: 0.9, setoresPrioritarios: 16 })`
 */
export function textoAlerta({ nivel, rt, setoresPrioritarios }: SituacaoAlerta): string {
  if (nivel === 2) {
    return 'Clima favorável ao mosquito. Reforce as visitas aos pontos estratégicos.'
  }
  if (nivel === 3) {
    return 'Transmissão sustentada. Intensifique bloqueios e mutirões nos setores do topo do ranking.'
  }
  if (nivel === 4) {
    const alvo = setoresPrioritarios ? `${setoresPrioritarios} setores` : 'setores'
    return `Epidemia. Concentre a força-tarefa nos ${alvo} mais prioritários e reforce a comunicação com a população.`
  }
  return textoNivelVerde(rt)
}

// Sem Rt não dá para dizer se está estável ou crescendo: o texto fica só com o que o nível garante.
function textoNivelVerde(rt: number | null): string {
  if (rt === null) {
    return 'Transmissão baixa. Mantenha a rotina de visitas e fique de olho nos pontos cegos.'
  }
  if (rt > 1) {
    return `Verde não quer dizer tranquilo: com Rt de ${formatarNumero(rt, 2)}, os casos estão crescendo. É a hora mais barata de agir, antes de o nível subir.`
  }
  return 'Transmissão baixa e estável. Mantenha a rotina de visitas e fique de olho nos pontos cegos.'
}

type SituacaoCasos = {
  se: number
  casos: number | null
  media: number | null
  semanas: number
  rt: number | null
}

/**
 * "O que isso quer dizer" dos casos: a semana atual contra a média do período e para onde o Rt aponta.
 *
 * Exemplo: `textoCasos({ se: 202646, casos: 76, media: 45, semanas: 13, rt: 1.39 })`
 */
export function textoCasos({ se, casos, media, semanas, rt }: SituacaoCasos): string {
  const semana = formatarSemana(se)
  if (casos === null || media === null) {
    return `Ainda não há estimativa de casos para a semana ${semana}.`
  }
  const acima = casos > media
  const frases = [
    `A semana ${semana} está ${acima ? 'acima' : 'dentro'} da média das últimas ${semanas}.`,
  ]
  if (acima && rt !== null && rt > 1) {
    frases.push(
      'Cada caso tende a gerar mais de um novo caso: se nada mudar, a curva continua subindo.',
    )
  }
  if (rt !== null && rt <= 1) {
    frases.push(`Com Rt de ${formatarNumero(rt, 2)}, a transmissão tende a desacelerar.`)
  }
  return frases.join(' ')
}

/**
 * "O que isso quer dizer" da chuva, pelo dia mais chuvoso da previsão mostrada.
 *
 * Exemplo: `textoChuva(diaMaisChuvoso(previsao), previsao.length)`
 */
export function textoChuva(pico: DiaPrevisao | null, dias: number): string {
  if (pico && (pico.precip_mm ?? 0) >= CHUVA_FORTE_MM) {
    return `Chuva forte seguida de calor enche pneus, calhas e vasos. Uns 7 a 10 dias depois do pico (${formatarDiaMes(pico.data)}), reforce as visitas nos setores do topo do plano.`
  }
  if (dias === 0) return 'Sem previsão do tempo carregada. Mantenha a rotina de visitas.'
  const prazo = dias === 1 ? 'o próximo dia' : `os próximos ${dias} dias`
  return `Pouca chuva prevista para ${prazo}. Mantenha a rotina de visitas.`
}

export type TotaisMapa = { setores: number; pontos: number | null; denuncias: number | null }

/**
 * Faixa de status do mapa: o setor sob o mouse ou, sem nenhum, o que está no mapa. Camada que
 * ainda não chegou da API fica de fora, em vez de aparecer como zero.
 *
 * Exemplo: `textoStatusMapa(null, { setores: 269, pontos: 80, denuncias: 35 })`
 */
export function textoStatusMapa(setor: SetorProps | null, totais: TotaisMapa): string {
  if (setor) {
    const partes = [
      `${setor.ranking}º`,
      setor.bairro,
      `prioridade ${formatarIndice(setor.prioridade)}`,
    ]
    if (setor.ponto_cego) partes.push('ponto cego')
    return partes.join(' · ')
  }
  const partes = [pluralizar(totais.setores, 'setor', 'setores')]
  if (totais.pontos !== null) {
    partes.push(pluralizar(totais.pontos, 'ponto estratégico', 'pontos estratégicos'))
  }
  if (totais.denuncias !== null) partes.push(pluralizar(totais.denuncias, 'denúncia', 'denúncias'))
  return [...partes, 'passe o mouse no mapa'].join(' · ')
}
