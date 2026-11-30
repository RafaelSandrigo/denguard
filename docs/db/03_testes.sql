SELECT 'prioridade fora de 0..1' AS falha, cd_setor
FROM prioridade_setor
WHERE prioridade IS NULL OR prioridade < 0 OR prioridade > 1;

SELECT 'componente nulo' AS falha, cd_setor
FROM prioridade_setor
WHERE c_risco IS NULL OR c_sem_cobertura IS NULL OR c_foco IS NULL OR c_pe IS NULL;

SELECT 'view nao cobre todos os setores' AS falha,
       (SELECT COUNT(*) FROM setores) AS setores,
       (SELECT COUNT(*) FROM prioridade_setor) AS linhas_view
WHERE (SELECT COUNT(*) FROM setores) <> (SELECT COUNT(*) FROM prioridade_setor);

SELECT 'ponto estrategico sem setor' AS falha, id, nome
FROM pontos_estrategicos
WHERE ativo AND cd_setor IS NULL;

SELECT 'ponto estrategico fora do setor informado' AS falha, p.id, p.nome
FROM pontos_estrategicos p
JOIN setores s ON s.cd_setor = p.cd_setor
WHERE NOT ST_Contains(s.geom, p.geom);

SELECT 'visita fora do setor informado' AS falha, v.id
FROM visitas v
JOIN setores s ON s.cd_setor = v.cd_setor
WHERE NOT ST_DWithin(s.geom::geography, v.geom::geography, 50);

SELECT 'visita com foco sem registro de foco' AS falha, v.id
FROM visitas v
LEFT JOIN focos f ON f.visita_id = v.id
WHERE v.tem_foco AND f.id IS NULL;

SELECT 'setor geometria invalida' AS falha, cd_setor
FROM setores
WHERE NOT ST_IsValid(geom);

SELECT 'alerta da cidade ausente' AS falha
WHERE NOT EXISTS (SELECT 1 FROM alertas_cidade WHERE geocode = '3506508');

SELECT 'setor sem visita deveria usar risco estrutural como foco estimado' AS falha, cd_setor
FROM prioridade_setor
WHERE foco_estimado AND c_foco <> c_risco;

SELECT 'motivo de foco em setor com foco estimado' AS falha, cd_setor
FROM prioridade_setor
WHERE foco_estimado AND EXISTS (SELECT 1 FROM unnest(motivos) AS motivo WHERE motivo LIKE '%foco%');

SELECT cd_setor, rotulo, ranking, prioridade, c_risco, c_sem_cobertura, c_foco, c_pe, ponto_cego
FROM prioridade_setor
ORDER BY ranking
LIMIT 10;
