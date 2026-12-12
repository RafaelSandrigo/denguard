import { describe, expect, it } from 'vitest'
import { umSetor } from '../test/setores'
import { textoAlerta, textoCasos, textoChuva, textoStatusMapa } from './textos'

describe('textoAlerta', () => {
  const alerta = (nivel: 1 | 2 | 3 | 4, rt: number | null) =>
    textoAlerta({ nivel, rt, setoresPrioritarios: 12 })

  it('avisa que verde com Rt acima de 1 é crescimento, com o Rt da API', () => {
    expect(alerta(1, 1.3872)).toBe(
      'Verde não quer dizer tranquilo: com Rt de 1,39, os casos estão crescendo. É a hora mais barata de agir, antes de o nível subir.',
    )
  })

  it('verde com Rt até 1 é estável', () => {
    expect(alerta(1, 1)).toContain('Transmissão baixa e estável.')
  })

  it('verde sem Rt não afirma tendência', () => {
    expect(alerta(1, null)).not.toMatch(/estável|crescendo/)
  })

  it('muda a orientação nos níveis 2, 3 e 4', () => {
    expect(alerta(2, 1.5)).toContain('Reforce as visitas aos pontos estratégicos')
    expect(alerta(3, 1.5)).toContain('bloqueios e mutirões')
    expect(alerta(4, 1.5)).toContain('nos 12 setores mais prioritários')
    expect(textoAlerta({ nivel: 4, rt: 1, setoresPrioritarios: null })).toContain(
      'nos setores mais prioritários',
    )
  })
})

describe('textoCasos', () => {
  const base = { se: 202646, casos: 76, media: 45.2, semanas: 13, rt: 1.39 }

  it('acima da média com Rt maior que 1: a curva continua subindo', () => {
    expect(textoCasos(base)).toBe(
      'A semana SE 46/2026 está acima da média das últimas 13. Cada caso tende a gerar mais de um novo caso: se nada mudar, a curva continua subindo.',
    )
  })

  it('dentro da média', () => {
    expect(textoCasos({ ...base, casos: 40 })).toBe(
      'A semana SE 46/2026 está dentro da média das últimas 13.',
    )
  })

  it('Rt até 1 tende a desacelerar', () => {
    expect(textoCasos({ ...base, rt: 0.9 })).toBe(
      'A semana SE 46/2026 está acima da média das últimas 13. Com Rt de 0,90, a transmissão tende a desacelerar.',
    )
  })

  it('não inventa comparação sem estimativa', () => {
    expect(textoCasos({ ...base, casos: null })).toBe(
      'Ainda não há estimativa de casos para a semana SE 46/2026.',
    )
  })
})

describe('textoChuva', () => {
  const dia = (precip_mm: number) => ({ data: '2026-12-06', temp_min: 21, temp_max: 29, precip_mm })

  it('pico de 20 mm ou mais pede reforço depois da data', () => {
    expect(textoChuva(dia(20), 7)).toContain('depois do pico (06/12)')
  })

  it('pouca chuva cita quantos dias a previsão tem', () => {
    expect(textoChuva(dia(19.9), 7)).toBe(
      'Pouca chuva prevista para os próximos 7 dias. Mantenha a rotina de visitas.',
    )
    expect(textoChuva(dia(2), 1)).toContain('para o próximo dia')
  })

  it('sem previsão diz que não há dado', () => {
    expect(textoChuva(null, 0)).toContain('Sem previsão do tempo')
  })
})

describe('textoStatusMapa', () => {
  const totais = { setores: 269, pontos: 80, denuncias: 1 }

  it('descreve o setor sob o mouse', () => {
    const setor = umSetor({ ranking: 2, bairro: 'Guatambu', prioridade: 0.7169, ponto_cego: true })
    expect(textoStatusMapa(setor, totais)).toBe('2º · Guatambu · prioridade 0,72 · ponto cego')
  })

  it('sem setor, conta o que está no mapa', () => {
    expect(textoStatusMapa(null, totais)).toBe(
      '269 setores · 80 pontos estratégicos · 1 denúncia · passe o mouse no mapa',
    )
  })

  it('camada que não chegou não vira zero', () => {
    expect(textoStatusMapa(null, { ...totais, pontos: null, denuncias: null })).toBe(
      '269 setores · passe o mouse no mapa',
    )
  })
})
