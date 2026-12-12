import type { PlanoSemana, PontosEstrategicosCollection } from '../api/types'

export const PLANO_EXEMPLO: PlanoSemana = {
  data_referencia: '2026-11-29T18:00:00Z',
  semana: 202647,
  agentes_por_equipe: 5,
  alerta: { nivel: 3, tendencia: 'subindo' },
  urgencia: 'alta',
  equipes: [
    {
      equipe: 1,
      setores: [
        {
          cd_setor: '350650805000002',
          rotulo: 'Jd Alvorada',
          prioridade: 0.84,
          motivos: [
            'risco estrutural alto (0,90)',
            'sem vistoria nos últimos 30 dias',
            'ponto cego',
          ],
        },
        {
          cd_setor: '350650805000007',
          rotulo: 'Vila Xavier',
          prioridade: 0.8,
          motivos: [],
        },
      ],
    },
    {
      equipe: 2,
      setores: [
        {
          cd_setor: '350650805000001',
          rotulo: 'Centro',
          prioridade: 0.61,
          motivos: ['1 ponto estratégico vencido'],
        },
      ],
    },
  ],
  pontos_estrategicos_vencidos: [
    { id: 1, nome: 'Borracharia X', cd_setor: '350650805000002', dias_sem_vistoria: null },
    { id: 2, nome: 'Lava-rápido Y', cd_setor: '350650805000001', dias_sem_vistoria: 22 },
  ],
  denuncias_pendentes: 3,
}

/**
 * Coleção do GET /pontos-estrategicos só com o que o cruzamento usa: id, setor e endereço.
 *
 * Exemplo: `pontosExemplo([{ id: 1, cd_setor: '350650805000002', endereco: 'Rua A, 10' }])`
 */
export function pontosExemplo(
  pontos: { id: number; cd_setor: string | null; endereco: string | null }[],
): PontosEstrategicosCollection {
  return {
    type: 'FeatureCollection',
    features: pontos.map(({ id, cd_setor, endereco }) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-50.345, -21.295] },
      properties: {
        id,
        nome: `Ponto ${id}`,
        categoria: 'borracharia',
        cnae: '4520006',
        endereco,
        precisao_geo: 'endereco',
        origem: 'cnpj',
        cd_setor,
        ultima_visita: null,
        dias_sem_vistoria: null,
        vencido: true,
      },
    })),
  }
}
