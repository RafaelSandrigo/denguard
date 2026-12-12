import { pluralizar } from '../painel/setor'
import type { Opcao } from './Escolha'
import { comFoco, type Situacao, type TipoDeposito, type TipoImovel, type Visita } from './visita'

export const TIPOS_IMOVEL: Opcao<TipoImovel>[] = [
  { valor: 'residencia', texto: 'Residência' },
  { valor: 'comercio', texto: 'Comércio' },
  { valor: 'terreno_baldio', texto: 'Terreno baldio' },
  { valor: 'ponto_estrategico', texto: 'Ponto estratégico' },
  { valor: 'outro', texto: 'Outro' },
]

export const SITUACOES: Opcao<Situacao>[] = [
  { valor: 'trabalhado', texto: 'Trabalhado', detalhe: 'entrei e vistoriei' },
  { valor: 'fechado', texto: 'Fechado', detalhe: 'ninguém em casa' },
  { valor: 'recusado', texto: 'Recusado', detalhe: 'morador recusou' },
]

export const SIM_NAO: Opcao<boolean>[] = [
  { valor: true, texto: 'Sim', detalhe: 'larva ou pupa' },
  { valor: false, texto: 'Não', detalhe: 'imóvel limpo' },
]

// Classificação de depósitos do Programa Nacional de Controle da Dengue.
export const DEPOSITOS: Opcao<TipoDeposito>[] = [
  { valor: 'A1', texto: 'A1', detalhe: "Caixa d'água elevada" },
  { valor: 'A2', texto: 'A2', detalhe: 'Tambor, tanque, cisterna' },
  { valor: 'B', texto: 'B', detalhe: 'Vaso, prato, bebedouro' },
  { valor: 'C', texto: 'C', detalhe: 'Calha, ralo, piscina' },
  { valor: 'D1', texto: 'D1', detalhe: 'Pneu' },
  { valor: 'D2', texto: 'D2', detalhe: 'Lixo, sucata, garrafa' },
  { valor: 'E', texto: 'E', detalhe: 'Bromélia, oco de árvore' },
]

/**
 * O que foi registrado, em uma linha, para a confirmação do envio.
 *
 * Exemplo: `resumirVisita(visita)` devolve `'Residência · Trabalhado · foco em 3 depósitos D1 (Pneu)'`
 */
export function resumirVisita(visita: Visita): string {
  const partes = [
    TIPOS_IMOVEL.find(({ valor }) => valor === visita.tipo_imovel)?.texto,
    SITUACOES.find(({ valor }) => valor === visita.situacao)?.texto,
  ]
  if (comFoco(visita)) partes.push(descreverFoco(visita))
  else if (visita.situacao === 'trabalhado') partes.push('sem foco')
  return partes.filter(Boolean).join(' · ')
}

function descreverFoco({ foco }: Visita): string {
  const deposito = DEPOSITOS.find(({ valor }) => valor === foco.tipo_deposito)
  const quantidade = pluralizar(foco.quantidade, 'depósito', 'depósitos')
  return `foco em ${quantidade} ${deposito?.texto} (${deposito?.detalhe})`
}
