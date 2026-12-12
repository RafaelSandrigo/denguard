import { describe, expect, it } from 'vitest'
import { PLANO_EXEMPLO, pontosExemplo } from '../test/planoSemana'
import { formatarPlanoCompletoWhatsapp, formatarPlanoWhatsapp } from './planoWhatsapp'
import { cruzarPontosVencidos } from './pontosDoPlano'

const URL_AGENTE = 'https://denguard.exemplo/agente'
const PONTOS = pontosExemplo([
  { id: 1, cd_setor: '350650805000002', endereco: 'Rua das Flores, 10' },
  { id: 2, cd_setor: '350650805000001', endereco: null },
])
const CRUZADOS = cruzarPontosVencidos(PLANO_EXEMPLO, PONTOS)

describe('formatarPlanoWhatsapp', () => {
  it('monta o texto da equipe com negrito, data em Brasília e o alerta da cidade', () => {
    const texto = formatarPlanoWhatsapp(PLANO_EXEMPLO, 1, CRUZADOS, URL_AGENTE)

    expect(texto.split('\n').slice(0, 3)).toEqual([
      '*Denguard | Plano da semana*',
      'Equipe 1 | Birigui | 29/11/2026',
      'Alerta da cidade: nível 3 (laranja), tendência subindo',
    ])
    expect(texto).toContain('*Setores (em ordem de prioridade)*')
    expect(texto.endsWith(`Registrar cada visita em: ${URL_AGENTE}`)).toBe(true)
  })

  it('lista os setores do mais prioritário ao menos prioritário, com vírgula e duas casas', () => {
    const invertido = {
      ...PLANO_EXEMPLO,
      equipes: [
        { ...PLANO_EXEMPLO.equipes[0], setores: [...PLANO_EXEMPLO.equipes[0].setores].reverse() },
      ],
    }
    const texto = formatarPlanoWhatsapp(invertido, 1, CRUZADOS, URL_AGENTE)

    expect(texto).toContain(
      '1. Jd Alvorada | prioridade 0,84\n   Motivos: risco estrutural alto (0,90); sem vistoria nos últimos 30 dias; ponto cego\n2. Vila Xavier | prioridade 0,80\n',
    )
  })

  it('mostra só os pontos vencidos dos setores da equipe', () => {
    const texto = formatarPlanoWhatsapp(PLANO_EXEMPLO, 1, CRUZADOS, URL_AGENTE)

    expect(texto).toContain(
      '*Pontos estratégicos com vistoria vencida*\n- Borracharia X, Rua das Flores, 10 (nunca vistoriado)',
    )
    expect(texto).not.toContain('Lava-rápido Y')
  })

  it('sem ponto vencido nos setores da equipe, não mostra a seção', () => {
    const semPontos = { ...PLANO_EXEMPLO, pontos_estrategicos_vencidos: [] }
    const texto = formatarPlanoWhatsapp(
      semPontos,
      1,
      cruzarPontosVencidos(semPontos, PONTOS),
      URL_AGENTE,
    )

    expect(texto).not.toContain('Pontos estratégicos')
  })

  it('ponto sem endereço no /pontos-estrategicos sai só com o nome, no setor certo', () => {
    const soUmEndereco = pontosExemplo([
      { id: 2, cd_setor: '350650805000001', endereco: 'Av. B, 5' },
    ])
    const cruzados = cruzarPontosVencidos(PLANO_EXEMPLO, soUmEndereco)
    const completo = formatarPlanoCompletoWhatsapp(PLANO_EXEMPLO, cruzados, URL_AGENTE)

    expect(formatarPlanoWhatsapp(PLANO_EXEMPLO, 1, cruzados, URL_AGENTE)).toContain(
      '- Borracharia X (nunca vistoriado)',
    )
    expect(completo).toContain('- Borracharia X (nunca vistoriado)')
    expect(completo).toContain('- Lava-rápido Y, Av. B, 5 (22 dias sem vistoria)')
  })
})

describe('formatarPlanoWhatsapp sem o GET /pontos-estrategicos', () => {
  it('ainda lista os vencidos dos setores da equipe, só sem endereço', () => {
    const texto = formatarPlanoWhatsapp(
      PLANO_EXEMPLO,
      1,
      cruzarPontosVencidos(PLANO_EXEMPLO, null),
      URL_AGENTE,
    )

    expect(texto).toContain(
      '*Pontos estratégicos com vistoria vencida*\n- Borracharia X (nunca vistoriado)',
    )
    expect(texto).not.toContain('Lava-rápido Y')
  })
})

describe('formatarPlanoCompletoWhatsapp', () => {
  it('traz todas as equipes, a urgência e o total de denúncias pendentes', () => {
    const texto = formatarPlanoCompletoWhatsapp(PLANO_EXEMPLO, CRUZADOS, URL_AGENTE)

    expect(texto).toContain('Plano completo | Birigui | 29/11/2026')
    expect(texto).toContain('Urgência alta | 2 equipes | 3 denúncias pendentes')
    expect(texto).toContain('*Equipe 1 | setores em ordem de prioridade*')
    expect(texto).toContain(
      '*Equipe 2 | setores em ordem de prioridade*\n1. Centro | prioridade 0,61',
    )
  })

  it('sem alerta carregado, avisa em vez de inventar nível', () => {
    const semAlerta = { ...PLANO_EXEMPLO, alerta: null, urgencia: null }
    const texto = formatarPlanoCompletoWhatsapp(semAlerta, CRUZADOS, URL_AGENTE)

    expect(texto).toContain('Alerta da cidade: sem alerta carregado')
    expect(texto).toContain('Urgência sem alerta')
  })
})
