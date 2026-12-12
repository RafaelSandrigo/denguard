import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FakeHttpClient } from '../test/FakeHttpClient'
import { PLANO_EXEMPLO, pontosExemplo } from '../test/planoSemana'
import {
  carregarImpressao,
  imprimirQuandoPronto,
  parametrosDaBusca,
  parametrosDoPlano,
  urlImpressao,
} from './impressao'
import { PlanoImpresso } from './PlanoImpresso'

const CAMINHO_PLANO = '/api/v1/plano-semana?equipes=2&setores_por_equipe=2'
const CAMINHO_PONTOS = '/api/v1/pontos-estrategicos'

describe('rota /plano/imprimir', () => {
  it('renderiza a capa e uma seção por equipe com os dados da API', async () => {
    const http = new FakeHttpClient({
      [CAMINHO_PLANO]: PLANO_EXEMPLO,
      [CAMINHO_PONTOS]: pontosExemplo([
        { id: 1, cd_setor: '350650805000002', endereco: 'Rua A, 1' },
      ]),
    })
    const dados = await carregarImpressao(http, { equipes: 2, setoresPorEquipe: 2 })
    const html = renderToStaticMarkup(<PlanoImpresso {...dados} />)

    expect(http.requestedPaths).toEqual([CAMINHO_PLANO, CAMINHO_PONTOS])
    expect(html.match(/class="impressao__equipe"/g)).toHaveLength(2)
    expect(html).toContain('aria-label="Equipe 1"')
    expect(html).toContain('aria-label="Equipe 2"')
    expect(html).toContain('Borracharia X, Rua A, 1 (nunca vistoriado)')
    expect(html).toContain('Lava-rápido Y (22 dias sem vistoria)')
    expect(html).toContain('Visitado ( )')
    expect(html).toContain('Foco encontrado ( )')
    expect(html).toContain('Responsável:')
    expect(html).toContain('Denguard | dados de campo simulados para demonstração')
  })

  it('sem os pontos estratégicos, imprime o plano com os vencidos sem endereço', async () => {
    const http = new FakeHttpClient({ [CAMINHO_PLANO]: PLANO_EXEMPLO })
    const dados = await carregarImpressao(http, { equipes: 2, setoresPorEquipe: 2 })

    expect(dados.pontos.map(({ id, endereco }) => [id, endereco])).toEqual([
      [1, null],
      [2, null],
    ])
  })
})

describe('parâmetros da impressão', () => {
  it('lê equipes e setores por equipe da URL', () => {
    expect(parametrosDaBusca('?equipes=3&setores_por_equipe=2&mock')).toEqual({
      equipes: 3,
      setoresPorEquipe: 2,
    })
  })

  it('valor ausente, fracionário ou fora de 1 a 10 volta ao padrão de 4', () => {
    expect(parametrosDaBusca('?equipes=0&setores_por_equipe=2.5')).toEqual({
      equipes: 4,
      setoresPorEquipe: 4,
    })
  })

  it('monta o link com os parâmetros do plano e mantém o ?mock', () => {
    expect(urlImpressao(parametrosDoPlano(PLANO_EXEMPLO), '?mock')).toBe(
      '/plano/imprimir?equipes=2&setores_por_equipe=2&mock',
    )
    expect(urlImpressao({ equipes: 4, setoresPorEquipe: 3 }, '')).toBe(
      '/plano/imprimir?equipes=4&setores_por_equipe=3',
    )
  })
})

describe('imprimirQuandoPronto', () => {
  it('só imprime depois que as fontes terminam de carregar', async () => {
    const chamadas: string[] = []
    let liberarFontes: () => void = () => undefined
    const fontes = { ready: new Promise<void>((resolver) => (liberarFontes = resolver)) }

    const impressao = imprimirQuandoPronto(fontes, () => chamadas.push('print'))
    await Promise.resolve()
    expect(chamadas).toEqual([])

    liberarFontes()
    await impressao
    expect(chamadas).toEqual(['print'])
  })
})
