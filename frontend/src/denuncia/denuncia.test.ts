import { describe, expect, it } from 'vitest'
import { DENUNCIA_VAZIA, MAX_DESCRICAO, montarFormDenuncia, validarDenuncia } from './denuncia'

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
    const form = montarFormDenuncia({ descricao: ' Pneus com água ', foto }, POSICAO)

    expect([...form.keys()]).toEqual(['lat', 'lon', 'descricao', 'foto'])
    expect(form.get('descricao')).toBe('Pneus com água')
    expect(form.get('lat')).toBe('-21.29')
  })

  it('não manda o campo foto quando não há foto', () => {
    const form = montarFormDenuncia({ descricao: 'Calha entupida', foto: null }, POSICAO)
    expect(form.has('foto')).toBe(false)
  })
})
