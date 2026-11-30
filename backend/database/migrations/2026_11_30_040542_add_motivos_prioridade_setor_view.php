<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE OR REPLACE VIEW prioridade_setor AS
WITH ref AS (
    SELECT COALESCE(MAX(visitado_em) FILTER (WHERE origem = 'simulado'), now()) AS data_referencia
    FROM visitas
),
vis AS (
    SELECT v.cd_setor,
           COUNT(*) FILTER (WHERE v.situacao = 'trabalhado') AS imoveis_trabalhados_30d,
           COUNT(*) FILTER (WHERE v.situacao = 'trabalhado' AND v.tem_foco) AS imoveis_com_foco_30d
    FROM visitas v
    CROSS JOIN ref
    WHERE v.visitado_em > ref.data_referencia - INTERVAL '30 days'
    GROUP BY v.cd_setor
),
ultima_pe AS (
    SELECT ponto_estrategico_id, MAX(visitado_em) AS ultima_visita
    FROM visitas
    WHERE ponto_estrategico_id IS NOT NULL
    GROUP BY ponto_estrategico_id
),
pe AS (
    SELECT p.cd_setor,
           COUNT(*) AS pe_total,
           COUNT(*) FILTER (WHERE u.ultima_visita IS NULL OR u.ultima_visita < ref.data_referencia - INTERVAL '15 days') AS pe_vencidos
    FROM pontos_estrategicos p
    CROSS JOIN ref
    LEFT JOIN ultima_pe u ON u.ponto_estrategico_id = p.id
    WHERE p.ativo AND p.cd_setor IS NOT NULL
    GROUP BY p.cd_setor
),
den AS (
    SELECT cd_setor, COUNT(*) AS denuncias_pendentes
    FROM denuncias
    WHERE status = 'pendente' AND cd_setor IS NOT NULL
    GROUP BY cd_setor
),
p75 AS (
    SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY risco_estrutural) AS corte_risco
    FROM setores
),
base AS (
    SELECT s.cd_setor,
           s.rotulo,
           s.bairro,
           s.domicilios,
           s.risco_estrutural,
           COALESCE(vis.imoveis_trabalhados_30d, 0) AS imoveis_trabalhados_30d,
           COALESCE(vis.imoveis_com_foco_30d, 0) AS imoveis_com_foco_30d,
           CASE WHEN s.domicilios = 0 THEN 1
                ELSE LEAST(COALESCE(vis.imoveis_trabalhados_30d, 0)::NUMERIC / s.domicilios, 1)
           END AS cobertura_30d,
           CASE WHEN COALESCE(vis.imoveis_trabalhados_30d, 0) > 0
                THEN vis.imoveis_com_foco_30d::NUMERIC / vis.imoveis_trabalhados_30d
           END AS indice_foco_30d,
           COALESCE(pe.pe_total, 0) AS pe_total,
           COALESCE(pe.pe_vencidos, 0) AS pe_vencidos,
           COALESCE(den.denuncias_pendentes, 0) AS denuncias_pendentes
    FROM setores s
    LEFT JOIN vis ON vis.cd_setor = s.cd_setor
    LEFT JOIN pe  ON pe.cd_setor  = s.cd_setor
    LEFT JOIN den ON den.cd_setor = s.cd_setor
),
componentes AS (
    SELECT b.*,
           (b.indice_foco_30d IS NULL) AS foco_estimado,
           CASE WHEN b.indice_foco_30d IS NULL THEN b.risco_estrutural
                ELSE LEAST(b.indice_foco_30d / 0.04, 1)
           END AS c_foco,
           LEAST(b.pe_vencidos::NUMERIC / 3, 1) AS c_pe,
           (1 - LEAST(b.cobertura_30d / 0.5, 1)) AS c_sem_cobertura
    FROM base b
),
pontuado AS (
    SELECT c.*,
           ROUND(0.4 * c.risco_estrutural + 0.3 * c.c_sem_cobertura + 0.2 * c.c_foco + 0.1 * c.c_pe, 4) AS prioridade,
           (c.risco_estrutural >= p75.corte_risco AND c.cobertura_30d < 0.10) AS ponto_cego
    FROM componentes c
    CROSS JOIN p75
)
SELECT p.cd_setor,
       p.rotulo,
       p.bairro,
       p.domicilios,
       p.risco_estrutural,
       p.imoveis_trabalhados_30d,
       p.imoveis_com_foco_30d,
       ROUND(p.cobertura_30d, 4) AS cobertura_30d,
       ROUND(p.indice_foco_30d, 4) AS indice_foco_30d,
       p.foco_estimado,
       p.pe_total,
       p.pe_vencidos,
       p.denuncias_pendentes,
       ROUND(p.risco_estrutural, 4) AS c_risco,
       ROUND(p.c_sem_cobertura, 4) AS c_sem_cobertura,
       ROUND(p.c_foco, 4) AS c_foco,
       ROUND(p.c_pe, 4) AS c_pe,
       p.prioridade,
       p.ponto_cego,
       RANK() OVER (ORDER BY p.prioridade DESC) AS ranking,
       (SELECT data_referencia FROM ref) AS data_referencia,
       array_remove(ARRAY[
           CASE WHEN p.risco_estrutural > 0.6
                THEN 'risco estrutural alto (' || replace(to_char(p.risco_estrutural, 'FM0.00'), '.', ',') || ')' END,
           CASE WHEN p.c_sem_cobertura > 0.6 AND p.imoveis_trabalhados_30d = 0
                THEN 'sem vistoria nos últimos 30 dias'
                WHEN p.c_sem_cobertura > 0.6 AND p.imoveis_trabalhados_30d < 20
                THEN 'cobertura baixa (' || p.imoveis_trabalhados_30d || ' de ' || p.domicilios || ' domicílios)'
                WHEN p.c_sem_cobertura > 0.6
                THEN 'cobertura baixa nos últimos 30 dias (' || ROUND(p.cobertura_30d * 100) || '%)' END,
           CASE WHEN p.foco_estimado OR p.c_foco <= 0.6 THEN NULL
                WHEN p.imoveis_trabalhados_30d < 20
                THEN 'foco em ' || p.imoveis_com_foco_30d || ' de ' || p.imoveis_trabalhados_30d
                     || CASE WHEN p.imoveis_trabalhados_30d = 1 THEN ' imóvel vistoriado' ELSE ' imóveis vistoriados' END
                ELSE 'índice de foco alto (' || replace(to_char(p.indice_foco_30d * 100, 'FM990.0'), '.', ',') || '%)' END,
           CASE WHEN p.ponto_cego THEN 'ponto cego' END,
           CASE WHEN p.pe_vencidos = 1 THEN '1 ponto estratégico vencido'
                WHEN p.pe_vencidos > 1 THEN p.pe_vencidos || ' pontos estratégicos vencidos' END
       ], NULL) AS motivos
FROM pontuado p
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP VIEW IF EXISTS prioridade_setor
SQL);
        DB::statement(<<<'SQL'
CREATE OR REPLACE VIEW prioridade_setor AS
WITH ref AS (
    SELECT COALESCE(MAX(visitado_em) FILTER (WHERE origem = 'simulado'), now()) AS data_referencia
    FROM visitas
),
vis AS (
    SELECT v.cd_setor,
           COUNT(*) FILTER (WHERE v.situacao = 'trabalhado') AS imoveis_trabalhados_30d,
           COUNT(*) FILTER (WHERE v.situacao = 'trabalhado' AND v.tem_foco) AS imoveis_com_foco_30d
    FROM visitas v
    CROSS JOIN ref
    WHERE v.visitado_em > ref.data_referencia - INTERVAL '30 days'
    GROUP BY v.cd_setor
),
ultima_pe AS (
    SELECT ponto_estrategico_id, MAX(visitado_em) AS ultima_visita
    FROM visitas
    WHERE ponto_estrategico_id IS NOT NULL
    GROUP BY ponto_estrategico_id
),
pe AS (
    SELECT p.cd_setor,
           COUNT(*) AS pe_total,
           COUNT(*) FILTER (WHERE u.ultima_visita IS NULL OR u.ultima_visita < ref.data_referencia - INTERVAL '15 days') AS pe_vencidos
    FROM pontos_estrategicos p
    CROSS JOIN ref
    LEFT JOIN ultima_pe u ON u.ponto_estrategico_id = p.id
    WHERE p.ativo AND p.cd_setor IS NOT NULL
    GROUP BY p.cd_setor
),
den AS (
    SELECT cd_setor, COUNT(*) AS denuncias_pendentes
    FROM denuncias
    WHERE status = 'pendente' AND cd_setor IS NOT NULL
    GROUP BY cd_setor
),
p75 AS (
    SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY risco_estrutural) AS corte_risco
    FROM setores
),
base AS (
    SELECT s.cd_setor,
           s.rotulo,
           s.bairro,
           s.domicilios,
           s.risco_estrutural,
           COALESCE(vis.imoveis_trabalhados_30d, 0) AS imoveis_trabalhados_30d,
           COALESCE(vis.imoveis_com_foco_30d, 0) AS imoveis_com_foco_30d,
           CASE WHEN s.domicilios = 0 THEN 1
                ELSE LEAST(COALESCE(vis.imoveis_trabalhados_30d, 0)::NUMERIC / s.domicilios, 1)
           END AS cobertura_30d,
           CASE WHEN COALESCE(vis.imoveis_trabalhados_30d, 0) > 0
                THEN vis.imoveis_com_foco_30d::NUMERIC / vis.imoveis_trabalhados_30d
           END AS indice_foco_30d,
           COALESCE(pe.pe_total, 0) AS pe_total,
           COALESCE(pe.pe_vencidos, 0) AS pe_vencidos,
           COALESCE(den.denuncias_pendentes, 0) AS denuncias_pendentes
    FROM setores s
    LEFT JOIN vis ON vis.cd_setor = s.cd_setor
    LEFT JOIN pe  ON pe.cd_setor  = s.cd_setor
    LEFT JOIN den ON den.cd_setor = s.cd_setor
),
componentes AS (
    SELECT b.*,
           (b.indice_foco_30d IS NULL) AS foco_estimado,
           CASE WHEN b.indice_foco_30d IS NULL THEN b.risco_estrutural
                ELSE LEAST(b.indice_foco_30d / 0.04, 1)
           END AS c_foco,
           LEAST(b.pe_vencidos::NUMERIC / 3, 1) AS c_pe,
           (1 - LEAST(b.cobertura_30d / 0.5, 1)) AS c_sem_cobertura
    FROM base b
),
pontuado AS (
    SELECT c.*,
           ROUND(0.4 * c.risco_estrutural + 0.3 * c.c_sem_cobertura + 0.2 * c.c_foco + 0.1 * c.c_pe, 4) AS prioridade,
           (c.risco_estrutural >= p75.corte_risco AND c.cobertura_30d < 0.10) AS ponto_cego
    FROM componentes c
    CROSS JOIN p75
)
SELECT p.cd_setor,
       p.rotulo,
       p.bairro,
       p.domicilios,
       p.risco_estrutural,
       p.imoveis_trabalhados_30d,
       p.imoveis_com_foco_30d,
       ROUND(p.cobertura_30d, 4) AS cobertura_30d,
       ROUND(p.indice_foco_30d, 4) AS indice_foco_30d,
       p.foco_estimado,
       p.pe_total,
       p.pe_vencidos,
       p.denuncias_pendentes,
       ROUND(p.risco_estrutural, 4) AS c_risco,
       ROUND(p.c_sem_cobertura, 4) AS c_sem_cobertura,
       ROUND(p.c_foco, 4) AS c_foco,
       ROUND(p.c_pe, 4) AS c_pe,
       p.prioridade,
       p.ponto_cego,
       RANK() OVER (ORDER BY p.prioridade DESC) AS ranking,
       (SELECT data_referencia FROM ref) AS data_referencia
FROM pontuado p
SQL);
    }
};
