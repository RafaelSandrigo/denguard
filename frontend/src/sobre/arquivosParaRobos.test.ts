import { describe, expect, it } from 'vitest'
import indexOriginal from '../../index.html?raw'
import llms from '../../public/llms.txt?raw'
import robots from '../../public/robots.txt?raw'
import sitemap from '../../public/sitemap.xml?raw'
import { telaDoCaminho } from '../rotas'
import {
  DESCRICAO_PARA_BUSCA,
  EVIDENCIAS,
  FATORES,
  PERGUNTAS,
  RESUMO,
  TITULO_DA_ABA,
} from './conteudo'

// O Prettier quebra linha entre os atributos de uma tag longa; para comparar, tudo vira um espaço.
const indexHtml = indexOriginal.replace(/\s+/g, ' ')
// No Windows o Git pode gravar o arquivo com CRLF; a comparação não depende do fim de linha.
const linhasDoRobots = robots.replace(/\r\n/g, '\n')
const SITE = 'https://denguard.sandrigo.com.br'

describe('arquivos para robôs em public/', () => {
  it('robots.txt libera o site e aponta para o sitemap', () => {
    expect(linhasDoRobots).toContain('User-agent: *\nAllow: /\n')
    expect(robots).not.toContain('Disallow')
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`)
  })

  it('sitemap.xml lista só as páginas para o público', () => {
    const caminhos = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url]) => new URL(url))

    expect(caminhos.map(({ origin }) => origin)).toEqual([SITE, SITE])
    expect(caminhos.map(({ pathname }) => telaDoCaminho(pathname))).toEqual(['sobre', 'denuncia'])
  })

  it('llms.txt usa o mesmo resumo, números e pesos da página pública', () => {
    expect(llms).toContain(RESUMO)
    for (const { numero } of EVIDENCIAS) expect(llms).toContain(numero)
    for (const { nome, peso } of FATORES) expect(llms).toContain(`${nome} (${peso}%)`)
  })
})

describe('metadados do index.html', () => {
  it('usa o título e a descrição da página pública', () => {
    expect(indexHtml).toContain(`<title>${TITULO_DA_ABA}</title>`)
    expect(indexHtml).toContain(`name="description" content="${DESCRICAO_PARA_BUSCA}"`)
    expect(indexHtml).toContain(`property="og:description" content="${DESCRICAO_PARA_BUSCA}"`)
  })

  it('tem JSON-LD válido com a mesma descrição', () => {
    const bloco = indexHtml.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)

    expect(JSON.parse(bloco?.[1] ?? '')).toMatchObject({
      '@type': 'WebApplication',
      description: DESCRICAO_PARA_BUSCA,
    })
  })

  it('aponta o endereço oficial da página pública', () => {
    expect(indexHtml).toContain(`<link rel="canonical" href="${SITE}/" />`)
  })

  it('descreve em FAQPage as mesmas perguntas e respostas da página', () => {
    const blocos = [...indexHtml.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)]
    const faq = blocos.map(([, json]) => JSON.parse(json)).find((b) => b['@type'] === 'FAQPage')

    expect(faq.mainEntity).toEqual(
      PERGUNTAS.map(({ pergunta, resposta }) => ({
        '@type': 'Question',
        name: pergunta,
        acceptedAnswer: { '@type': 'Answer', text: resposta },
      })),
    )
  })
})
