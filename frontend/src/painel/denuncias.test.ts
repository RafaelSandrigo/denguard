import { describe, expect, it } from 'vitest'
import type { DenunciaProps } from '../api/types'
import { dataDenuncia, detalheDenuncia } from './denuncias'

const DENUNCIA: DenunciaProps = {
  id: 1,
  cd_setor: '350650805000231',
  descricao: 'Pneus velhos expostos à chuva',
  status: 'pendente',
  criado_em: '2026-11-17T15:59:56Z',
  tem_foto: true,
}

describe('dataDenuncia', () => {
  it('mostra o dia no fuso de Birigui, não em UTC', () => {
    expect(dataDenuncia('2026-11-17T15:59:56Z')).toBe('17/11')
    expect(dataDenuncia('2026-11-18T01:00:00Z')).toBe('17/11')
  })

  it('recusa data fora do formato, dizendo o valor recebido', () => {
    expect(() => dataDenuncia('ontem')).toThrow('criado_em "ontem" fora do esperado')
  })
})

describe('detalheDenuncia', () => {
  it('diz quando foi aberta e se tem foto', () => {
    expect(detalheDenuncia(DENUNCIA)).toBe('aberta em 17/11 · com foto')
    expect(detalheDenuncia({ ...DENUNCIA, tem_foto: false })).toBe('aberta em 17/11')
  })
})
