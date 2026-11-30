import { describe, expect, it } from 'vitest'
import type { PontoEstrategicoProps } from '../api/types'
import { avisoPrecisao, categoriasPresentes, classeMarcador, situacaoPonto } from './pontos'

const PONTO: PontoEstrategicoProps = {
  id: 1,
  nome: 'Borracharia (exemplo 1)',
  categoria: 'borracharia',
  cnae: '4520006',
  endereco: null,
  precisao_geo: 'endereco',
  origem: 'cnpj',
  cd_setor: '350650805000002',
  ultima_visita: '2026-11-07',
  dias_sem_vistoria: 22,
  vencido: true,
}

describe('situacaoPonto', () => {
  it('conta os dias sem vistoria do ponto vencido', () => {
    expect(situacaoPonto(PONTO)).toBe('vencido: 22 dias sem vistoria')
  })

  it('diz quando o ponto nunca foi vistoriado', () => {
    const nunca = { ...PONTO, ultima_visita: null, dias_sem_vistoria: null }
    expect(situacaoPonto(nunca)).toBe('vencido: nunca vistoriado')
  })

  it('mostra a última vistoria do ponto em dia, no singular quando é 1 dia', () => {
    expect(situacaoPonto({ ...PONTO, vencido: false, dias_sem_vistoria: 1 })).toBe(
      'em dia: vistoriado há 1 dia',
    )
  })
})

describe('avisoPrecisao', () => {
  it('avisa só quando o local veio da rua ou do CEP', () => {
    expect(avisoPrecisao(PONTO)).toBeNull()
    expect(avisoPrecisao({ ...PONTO, precisao_geo: 'manual' })).toBeNull()
    expect(avisoPrecisao({ ...PONTO, precisao_geo: 'rua' })).toBe('local aproximado (pela rua)')
  })
})

describe('classeMarcador', () => {
  it('combina a situação com o contorno de local aproximado', () => {
    expect(classeMarcador(PONTO)).toBe('pe pe--vencido')
    expect(classeMarcador({ ...PONTO, vencido: false, precisao_geo: 'cep' })).toBe(
      'pe pe--em-dia pe--aproximado',
    )
  })
})

describe('categoriasPresentes', () => {
  it('lista as categorias do mapa na ordem da legenda, sem repetir', () => {
    const pontos = [
      { ...PONTO, categoria: 'pneus' as const },
      PONTO,
      { ...PONTO, categoria: 'pneus' as const },
    ]
    expect(categoriasPresentes(pontos)).toEqual(['borracharia', 'pneus'])
  })
})
