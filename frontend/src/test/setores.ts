import type { SetorProps } from '../api/types'

const SETOR: SetorProps = {
  cd_setor: '350650805000001',
  rotulo: 'Centro · Rua A',
  bairro: 'Centro',
  domicilios: 100,
  risco_estrutural: 0.5,
  imoveis_trabalhados_30d: 0,
  imoveis_com_foco_30d: 0,
  cobertura_30d: 0,
  indice_foco_30d: null,
  foco_estimado: false,
  pe_total: 0,
  pe_vencidos: 0,
  denuncias_pendentes: 0,
  c_risco: 0.5,
  c_sem_cobertura: 1,
  c_foco: 0,
  c_pe: 0,
  prioridade: 0.5,
  ponto_cego: false,
  ranking: 1,
  motivos: [],
}

/**
 * Setor de teste com os campos que importam para o caso; o resto fica neutro.
 *
 * Exemplo: `umSetor({ ranking: 2, ponto_cego: true })`
 */
export function umSetor(campos: Partial<SetorProps> = {}): SetorProps {
  return { ...SETOR, ...campos }
}
