export type Vista = 'geral' | 'plano' | 'denuncias'
export type Popup = 'alerta' | 'casos' | 'chuva' | 'lista' | 'pes-vencidos'

// A origem é o botão clicado: o popup nasce dele e devolve o foco a ele ao fechar.
export type PopupAberto = { popup: Popup; origem: HTMLElement }

export type EstadoPainel = {
  vista: Vista
  soCegos: boolean
  selecionado: string | null
  aberto: PopupAberto | null
}

export type AcaoPainel =
  | { tipo: 'irPara'; vista: Vista }
  | { tipo: 'alternarCegos' }
  | { tipo: 'verCegos' }
  | { tipo: 'selecionar'; cdSetor: string | null }
  | { tipo: 'verNaVisaoGeral'; cdSetor: string }
  | { tipo: 'abrir'; aberto: PopupAberto }
  | { tipo: 'fechar' }

export const PAINEL_INICIAL: EstadoPainel = {
  vista: 'geral',
  soCegos: false,
  selecionado: null,
  aberto: null,
}

/**
 * Navegação do painel num lugar só: trocar de tela, ligar o filtro de pontos cegos ou escolher
 * um setor sempre fecha o popup e a lista completa, para nada ficar aberto sobre outro assunto.
 *
 * Exemplo: `reduzirPainel(PAINEL_INICIAL, { tipo: 'irPara', vista: 'plano' }).vista`
 */
export function reduzirPainel(estado: EstadoPainel, acao: AcaoPainel): EstadoPainel {
  switch (acao.tipo) {
    case 'irPara':
      return { ...PAINEL_INICIAL, vista: acao.vista }
    case 'alternarCegos':
      return { ...PAINEL_INICIAL, soCegos: !estado.soCegos }
    case 'verCegos':
      return { ...PAINEL_INICIAL, soCegos: true }
    case 'selecionar':
      return { ...estado, selecionado: acao.cdSetor, aberto: null }
    case 'verNaVisaoGeral':
      return { ...PAINEL_INICIAL, selecionado: acao.cdSetor }
    case 'abrir':
      return { ...estado, aberto: acao.aberto }
    case 'fechar':
      return { ...estado, aberto: null }
  }
}

/**
 * Título da tela atual, no topo do painel.
 *
 * Exemplo: `tituloDaVista('plano')` devolve `'Plano da semana'`
 */
export function tituloDaVista(vista: Vista): string {
  return { geral: 'Visão geral', plano: 'Plano da semana', denuncias: 'Denúncias dos moradores' }[
    vista
  ]
}
