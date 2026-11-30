CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE setores (
    cd_setor            VARCHAR(16) PRIMARY KEY,
    rotulo              TEXT NOT NULL,
    bairro              TEXT,
    geom                geometry(MultiPolygon, 4326) NOT NULL,
    domicilios          INTEGER NOT NULL CHECK (domicilios >= 0),
    populacao           INTEGER CHECK (populacao >= 0),
    area_km2            NUMERIC(10,4) NOT NULL CHECK (area_km2 > 0),
    pct_agua_inadequada NUMERIC(5,4) NOT NULL CHECK (pct_agua_inadequada BETWEEN 0 AND 1),
    pct_lixo_sem_coleta NUMERIC(5,4) NOT NULL CHECK (pct_lixo_sem_coleta BETWEEN 0 AND 1),
    densidade_hab_km2   NUMERIC(12,2) NOT NULL CHECK (densidade_hab_km2 >= 0),
    risco_estrutural    NUMERIC(5,4) NOT NULL CHECK (risco_estrutural BETWEEN 0 AND 1),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX setores_geom_idx ON setores USING GIST (geom);

CREATE TABLE pontos_estrategicos (
    id            BIGSERIAL PRIMARY KEY,
    id_externo    CHAR(64) NOT NULL,
    nome          TEXT NOT NULL,
    cnae          CHAR(7),
    categoria     TEXT NOT NULL CHECK (categoria IN ('borracharia','lava_rapido','pneus','desmanche','sucata_reciclagem','cemiterio','outro')),
    origem        TEXT NOT NULL CHECK (origem IN ('cnpj','manual','osm')),
    endereco      TEXT,
    geom          geometry(Point, 4326),
    precisao_geo  TEXT NOT NULL CHECK (precisao_geo IN ('endereco','rua','cep','manual')),
    cd_setor      VARCHAR(16) REFERENCES setores(cd_setor),
    ativo         BOOLEAN NOT NULL DEFAULT true,
    mei           BOOLEAN NOT NULL DEFAULT false,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (id_externo)
);

CREATE INDEX pontos_estrategicos_geom_idx ON pontos_estrategicos USING GIST (geom);
CREATE INDEX pontos_estrategicos_setor_idx ON pontos_estrategicos (cd_setor);

CREATE TABLE alertas_cidade (
    geocode       CHAR(7) NOT NULL,
    municipio     TEXT NOT NULL,
    se            INTEGER NOT NULL,
    data_ini_se   DATE NOT NULL,
    nivel         SMALLINT NOT NULL CHECK (nivel BETWEEN 1 AND 4),
    casos         INTEGER,
    casos_est     NUMERIC(12,2),
    rt            NUMERIC(8,4),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (geocode, se)
);

CREATE TABLE clima_previsao (
    geocode       CHAR(7) NOT NULL,
    data          DATE NOT NULL,
    temp_min      NUMERIC(5,2),
    temp_max      NUMERIC(5,2),
    precip_mm     NUMERIC(7,2),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (geocode, data)
);

CREATE TABLE visitas (
    id                    BIGSERIAL PRIMARY KEY,
    cd_setor              VARCHAR(16) NOT NULL REFERENCES setores(cd_setor),
    ponto_estrategico_id  BIGINT REFERENCES pontos_estrategicos(id),
    tipo_imovel           TEXT NOT NULL CHECK (tipo_imovel IN ('residencia','comercio','terreno_baldio','ponto_estrategico','outro')),
    situacao              TEXT NOT NULL CHECK (situacao IN ('trabalhado','fechado','recusado')),
    tem_foco              BOOLEAN NOT NULL DEFAULT false,
    agente                TEXT NOT NULL,
    geom                  geometry(Point, 4326) NOT NULL,
    visitado_em           TIMESTAMPTZ NOT NULL,
    origem                TEXT NOT NULL CHECK (origem IN ('campo','simulado')),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (situacao = 'trabalhado' OR tem_foco = false),
    CHECK (tipo_imovel <> 'ponto_estrategico' OR ponto_estrategico_id IS NOT NULL)
);

CREATE INDEX visitas_setor_data_idx ON visitas (cd_setor, visitado_em);
CREATE INDEX visitas_pe_idx ON visitas (ponto_estrategico_id, visitado_em);

CREATE TABLE focos (
    id             BIGSERIAL PRIMARY KEY,
    visita_id      BIGINT NOT NULL REFERENCES visitas(id) ON DELETE CASCADE,
    tipo_deposito  TEXT NOT NULL CHECK (tipo_deposito IN ('A1','A2','B','C','D1','D2','E')),
    quantidade     INTEGER NOT NULL DEFAULT 1 CHECK (quantidade > 0),
    foto_path      TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX focos_visita_idx ON focos (visita_id);

CREATE TABLE denuncias (
    id           BIGSERIAL PRIMARY KEY,
    cd_setor     VARCHAR(16) REFERENCES setores(cd_setor),
    geom         geometry(Point, 4326) NOT NULL,
    descricao    TEXT,
    foto_path    TEXT,
    status       TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','vistoriada')),
    visita_id    BIGINT REFERENCES visitas(id),
    origem       TEXT NOT NULL CHECK (origem IN ('cidadao','simulado')),
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX denuncias_setor_status_idx ON denuncias (cd_setor, status);