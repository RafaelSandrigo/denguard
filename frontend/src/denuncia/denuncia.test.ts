import { describe, expect, it } from 'vitest'
import {
  AGRADECIMENTO_DUPLICADA,
  AGRADECIMENTO_NOVA,
  DENUNCIA_VAZIA,
  MAX_DESCRICAO,
  montarFormDenuncia,
  textoAgradecimento,
  validarDenuncia,
} from './denuncia'

const POSICAO = { lat: -21.29, lon: -50.34 }

describe('validarDenuncia', () => {
  it('pede a descrição quando ela está vazia ou só com espaços', () => {
    expect(validarDenuncia(DENUNCIA_VAZIA)).toEqual(['Conte o que você viu.'])
    expect(validarDenuncia({ ...DENUNCIA_VAZIA, descricao: '   ' })).toEqual([
      'Conte o que você viu.',
    ])
  })

  it('recusa descrição acima do limite do contrato, dizendo o tamanho recebido', () => {
    const longa = 'a'.repeat(MAX_DESCRICAO + 1)
    expect(validarDenuncia({ ...DENUNCIA_VAZIA, descricao: longa })).toEqual([
      'A descrição tem 501 caracteres; o limite é 500.',
    ])
  })

  it('libera o envio com descrição e sem foto', () => {
    expect(validarDenuncia({ ...DENUNCIA_VAZIA, descricao: 'Piscina com água verde' })).toEqual([])
  })
})

describe('montarFormDenuncia', () => {
  it('envia só localização, descrição e foto, sem nenhum dado pessoal', () => {
    const foto = new Blob(['jpeg'], { type: 'image/jpeg' })
    const form = montarFormDenuncia({ descricao: ' Pneus com água ', foto, site: '' }, POSICAO)

    expect([...form.keys()]).toEqual(['lat', 'lon', 'descricao', 'site', 'foto'])
    expect(form.get('descricao')).toBe('Pneus com água')
    expect(form.get('lat')).toBe('-21.29')
  })

  it('manda o honeypot site sempre, vazio quando é gente de verdade', () => {
    const form = montarFormDenuncia({ ...DENUNCIA_VAZIA, descricao: 'Calha entupida' }, POSICAO)
    expect(form.get('site')).toBe('')
  })

  it('repassa o que o bot escreveu no honeypot', () => {
    const form = montarFormDenuncia(
      { ...DENUNCIA_VAZIA, descricao: 'x', site: 'http://spam' },
      POSICAO,
    )
    expect(form.get('site')).toBe('http://spam')
  })

  it('não manda o campo foto quando não há foto', () => {
    const form = montarFormDenuncia({ ...DENUNCIA_VAZIA, descricao: 'Calha entupida' }, POSICAO)
    expect(form.has('foto')).toBe(false)
  })
})

describe('textoAgradecimento', () => {
  it('agradece e promete a visita quando a denúncia é nova', () => {
    expect(textoAgradecimento(false)).toBe(AGRADECIMENTO_NOVA)
  })

  it('avisa em palavras simples que o local já tinha denúncia', () => {
    expect(textoAgradecimento(true)).toBe(AGRADECIMENTO_DUPLICADA)
    expect(AGRADECIMENTO_DUPLICADA).toBe(
      'Já recebemos uma denúncia neste local. Obrigado, a equipe já foi avisada.',
    )
  })
})
