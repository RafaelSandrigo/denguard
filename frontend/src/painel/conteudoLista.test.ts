import { describe, expect, it } from 'vitest'
import type { PlanoSemana, SetoresCollection } from '../api/types'
import { umSetor } from '../test/setores'
import { type DadosDoPainel, montarConteudo } from './conteudoLista'
import { calcularFaixas } from './cores'
import { indexarSetores } from './itens'

const SETORES = [
  umSetor({ cd_setor: 'a', ranking: 1, ponto_cego: true, prioridade: 0.9 }),
  umSetor({ cd_setor: 'b', ranking: 2, prioridade: 0.2 }),
]
const PAINEL: DadosDoPainel = {
  setores: {
    type: 'FeatureCollection',
    data_referencia: '2026-11-29T18:00:00Z',
    features: SETORES.map((properties) => ({
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [] },
      properties,
    })),
  } satisfies SetoresCollection,
  porCodigo: indexarSetores(SETORES),
  faixas: calcularFaixas([0.2, 0.9]),
  denuncias: null,
  plano: null,
}

describe('montarConteudo', () => {
  it('visão geral lista todos os setores', () => {
    const conteudo = montarConteudo('geral', false, PAINEL)
    expect(conteudo.itens).toHaveLength(2)
    expect(conteudo.verTodas).toBe('Ver o ranking completo (2)')
  })

  it('com o filtro, lista só os pontos cegos', () => {
    const conteudo = montarConteudo('geral', true, PAINEL)
    expect(conteudo.itens?.map(({ chave }) => chave)).toEqual(['a'])
    expect(conteudo.verTodas).toBe('Ver todas (1)')
  })

  it('denúncias e plano que não chegaram ficam como carregando, não como vazios', () => {
    expect(montarConteudo('denuncias', false, PAINEL).itens).toBeNull()
    expect(montarConteudo('plano', false, PAINEL).itens).toBeNull()
  })

  it('resume o plano em uma linha', () => {
    const plano = {
      agentes_por_equipe: 5,
      equipes: [
        {
          equipe: 1,
          setores: [{ cd_setor: 'a', rotulo: 'Centro', prioridade: 0.9, motivos: [] }],
        },
      ],
    } as Partial<PlanoSemana> as PlanoSemana
    expect(montarConteudo('plano', false, { ...PAINEL, plano }).subtitulo).toBe(
      '1 setor · 5 agentes por equipe',
    )
  })
})
