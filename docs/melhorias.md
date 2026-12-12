# Melhorias identificadas

Backlog de melhorias percebidas durante o desenvolvimento e que não entraram na entrega da vez.

**Como registrar:** adicione uma linha na tabela no mesmo commit em que a melhoria foi percebida.
Use o próximo ID livre. Ao concluir, mova a linha para "Concluídas" com o commit ou PR.

| Campo | Conteúdo |
|---|---|
| Problema | O que está errado ou falta, em uma frase. |
| Proposta | O que fazer, em uma frase. |
| Origem | Onde foi percebida (arquivo, PR, issue). |

## Pendentes

| ID | Problema | Proposta | Origem |
|---|---|---|---|
| M2 | Não há CI: o `make check` só roda na máquina de quem lembra. | Workflow do GitHub Actions rodando lint e testes em cada PR. | Base do projeto |
| M3 | A CSP de produção libera `img-src https:` inteiro, por causa dos tiles de mapa ainda não escolhidos. | Restringir aos domínios do provedor de tiles quando ele for definido. | `docker/web/templates/default.conf.template` |
| M4 | O fluxo de autenticação da SPA não está definido (Sanctum instalado, sem login). | Decidir entre sessão SPA (cookie) e token; registrar em ADR. | Base do projeto |
| M5 | Não há camada para tipos espaciais no Eloquent (casts de `geography`/`geometry`). | Criar um cast/value object `Coordinates` do projeto, atrás de uma interface, antes da primeira tabela espacial. | Base do projeto |
| M6 | O frontend não tem roteamento nem cache de dados do servidor. | Adotar React Router e TanStack Query quando surgirem as primeiras telas. | Base do projeto |
| M7 | Não há testes de componentes React. | Adicionar jsdom + Testing Library ao Vitest. | Base do projeto |
| M8 | O healthcheck do Postgres usa `pg_isready` pelo socket e pode ficar "healthy" durante os scripts de init. | Checar por TCP (`-h 127.0.0.1`) para só liberar a aplicação depois do init. | `docker-compose*.yml` |
| M9 | Não há análise estática no backend. | Adicionar Larastan ao `make lint`. | Base do projeto |
| M12 | `denuncias` usa `criado_em`, enquanto as demais tabelas usam `created_at`; os timestamps do Eloquent vão precisar de configuração própria nesse model. | Padronizar para `created_at` em `docs/db/01_schema.sql` e numa migration nova, ou declarar `CREATED_AT = 'criado_em'` no model. | `docs/db/01_schema.sql` |
| M13 | As migrations repetem o SQL de `docs/db/`; os dois podem divergir sem que nada avise. | Teste que compara o schema migrado (`pg_dump --schema-only`) com o resultado de aplicar `docs/db/`. | `database/migrations` |
| M15 | A maioria dos pontos estratégicos tem precisão de rua (Nominatim); em avenida longa o ponto pode cair no setor censitário vizinho. | Geocodificar pelo CNEFE 2022 do IBGE, que traz coordenada por endereço. | `etl/f2-cnpj/geocodificar.py` |
| M16 | Os scripts da F2 não têm anotações de tipo. | Adicionar type hints e checagem com mypy. | `etl/f2-cnpj/` |
| M17 | O `geocodificar.py` chama o Nominatim direto e não dá para testar sem rede. | Isolar o cliente atrás de uma interface e usar um fake nos testes, como na F3. | `etl/f2-cnpj/geocodificar.py` |
| M18 | Os scripts da F2 usam `print` em vez de log estruturado. | Trocar por log em JSON, no padrão de `docs/convencoes.md`. | `etl/f2-cnpj/` |
| M19 | Parâmetro vazio (`?vencidos=`, `?limite=`) gera a mensagem `inválido: empty`: o Laravel escreve `empty` fixo no `:input` de valor nulo. | Tratar o valor nulo no `ContractErrorRenderer` ou numa regra própria, escrevendo `vazio`. | `app/Http/Requests/` |
| M20 | `.env.example` e `.env.local.example` definem `APP_TIMEZONE=America/Sao_Paulo`, mas `config/app.php` fixa `UTC`; a variável não tem efeito e confunde. | Remover `APP_TIMEZONE` dos exemplos (a API trabalha em UTC; o fuso do município fica em `DENGUARD_TIMEZONE`). | `config/app.php` |
| M21 | As fotos dos focos e das denúncias ficam no disco `public` (`storage/app/public/focos` e `denuncias`), mas nada as serve: o nginx manda `/storage` para a SPA e não há `storage:link`. | Quando o painel for exibir fotos, servir `/storage` no nginx (local e produção) a partir do volume `storage`, ou criar um endpoint. | `docker/web/`, `config/filesystems.php` |
| M22 | Requisição acima de 20 MB (nginx e `post_max_size`) volta `413` fora do formato de erro do contrato (HTML do nginx ou `PostTooLargeException`). | Renderizar `PostTooLargeException` como `{erro, mensagem}` e, no nginx, uma página de erro JSON para `/api`. | `bootstrap/app.php`, `docker/web/` |
| M23 | O `make prod-release` não roda a carga do ETL: se o commit muda `etl/*/saida`, os dados novos só entram quando alguém lembra do `make prod-dados-carregar`. | Rodar a carga no `prod-release` quando `git diff` entre o commit anterior e o novo tocar `etl/*/saida` ou `etl/*/carregar.py`. | `Makefile` |
| M24 | No `/plano-semana`, a última equipe recebe os setores que sobraram depois das outras e pode ficar com setores espalhados pela cidade. | Depois do guloso, trocar setores entre equipes enquanto a soma das distâncias à semente diminuir, ou usar a M26. | `app/Services/SetorProximityGrouper.php` |
| M25 | O `/plano-semana` dá o mesmo número de setores a cada equipe, mas a carga é desigual: setores diferem em domicílios e em pontos estratégicos. | Dividir pela soma de `domicilios` (e pontos estratégicos) em vez da contagem de setores. | `app/Actions/BuildPlanoSemana.php` |
| M26 | A divisão por proximidade é gulosa, não um agrupamento de verdade. | Avaliar `ST_ClusterKMeans` sobre os setores escolhidos, com o número de equipes como `k`, comparando com o guloso nos dados de Birigui. | `app/Services/SetorProximityGrouper.php` |
| M27 | A máscara de contato da `descricao` das denúncias é uma regex simples: não pega nome próprio, telefone por extenso ("nove nove oito...") nem com separadores incomuns, e pode mascarar um número de 8 dígitos que não é telefone. | Avaliar um detector de dados pessoais (ou moderação manual antes de exibir o texto) e medir com denúncias reais anonimizadas. | `app/Services/ContactMasker.php` |
| M29 | O mapa usa os tiles oficiais do OpenStreetMap, que o `00_PLANO.md` desaconselha para a demo; a Carto, sugerida no plano, passou a exigir chave. | Avaliar um provedor com plano gratuito liberado por domínio (ex.: Stadia) e, com o provedor definido, fechar o `img-src` da CSP (M3). | `frontend/src/mapa/CamadaTiles.tsx` |
| M30 | A view `prioridade_setor` conta os pontos estratégicos de MEI em `pe_total`/`pe_vencidos`, mas a API esconde os MEI em `/pontos-estrategicos` e no `/plano-semana`: o painel diz "4 PEs vencidos" num setor e nenhum aparece no mapa nem no plano. | Filtrar `NOT p.mei` também na view (o MEI fica de fora por privacidade, então não deveria pesar na prioridade), com migration recriando a view. | `docs/db/02_view_prioridade_setor.sql` |
| M34 | O painel monta o ranking e os pontos cegos a partir do `/setores`; `fetchRanking`, `fetchPontosCegos` e os mocks `ranking.json` e `pontos_cegos.json` ficaram sem uso na tela. | Remover as funções e os mocks, ou passar a usá-los se o `/setores` deixar de trazer todos os campos. | `frontend/src/api/painelApi.ts` |
| M35 | A denúncia não tem tipo (pneu, piscina, lixo...), então o painel resume por setor, não por assunto. | Campo de tipo opcional no `POST /denuncias`, com botões na tela do morador. | redesign do front |
| M36 | No Windows, o Vite no container não percebe mudanças de arquivo com `CHOKIDAR_USEPOLLING=false`, e a tela fica antiga até o `make restart`. | Documentar no `README.md` ou detectar o sistema no `Makefile`. | `.env.local.example` |
| M37 | As frases de orientação por nível de alerta são genéricas. | Conferir com o plano de contingência oficial do município. | `frontend/src/painel/textos.ts` |
| M38 | O `GET /plano-semana` levou cerca de 6 s no ambiente local (`/setores`, 2,6 s), e o plano demora a responder aos botões de − e +. | Medir as consultas e guardar o resultado em cache no Redis. | `backend/` |
| M39 | A logo oficial só existe como captura de tela: os PNGs têm baixa resolução (escudo de 179 px) e o ícone de 512 px é ampliado. | Obter o arquivo vetorial (SVG) do autor da logo e gerar de novo os PNGs, o favicon e a `og-image`. | `frontend/src/marca/` |
| M40 | A previsão versionada em `etl/f3-infodengue-clima/saida/clima.csv` acaba em 2026-12-13 e o último alerta é da SE 202646; como o `/alerta` filtra a previsão "de hoje em diante", a partir de 2026-12-14 o painel mostra o alerta sem previsão nenhuma, e nada atualiza os dados sozinho (`routes/console.php` não agenda nada). | Já: rodar a F3 de novo e carregar antes da final. Depois: comando agendado no Laravel que busca InfoDengue (semanal) e Open-Meteo (diário) e faz upsert, com o ETL versionado como carga inicial. | `etl/f3-infodengue-clima/saida/`, `routes/console.php` |
| M41 | A `data_referencia` da view é a última visita simulada (2026-11-30), não `now()`: enquanto houver dados simulados, o relógio da prioridade fica parado, os pontos estratégicos nunca vencem pela passagem do tempo e as visitas simuladas contam na janela de 30 dias para sempre. | Na carga da F4, ancorar a simulação na data da carga (`--ate` = agora) ou trocar a referência para `now()` quando houver visitas de `origem = 'campo'`. | `docs/db/02_view_prioridade_setor.sql`, `etl/f4-simulacao/` |
| M42 | A produção usa Cloudflare Tunnel, então a origem não precisa de porta pública; mas, se o Traefik do servidor ainda publicar 80/443 na internet, quem falar direto com o IP forja o `CF-Connecting-IP` e o nginx (`real_ip_header`) trata o IP forjado como real, burlando os limites por IP (`throttle:denuncias`, `throttle:visitas`). O repositório está correto para a cadeia Cloudflare -> Traefik -> nginx. | Confirmar no servidor que o Traefik não publica portas para a internet (só o `cloudflared` fala com ele); se publicar, fechar no firewall ou restringir às faixas da Cloudflare (`ipAllowList`). | `docker/web/templates/default.conf.template` |
| M43 | O `/denuncia` só tem honeypot, duplicata por proximidade e teto por setor contra abuso; um atacante com muitos IPs e pontos distantes ainda enche o teto de um setor e bloqueia denúncias legítimas por 1 hora. | CAPTCHA (Cloudflare Turnstile) no `/denuncia`, atrás de uma interface do projeto (`CaptchaVerifier`), se o abuso continuar. | `app/Actions/RegisterDenuncia.php` |
| M44 | No `/agente`, enquanto o `GET /pontos-estrategicos` não responde (ou se falha), o formulário recebe uma lista vazia e, em "ponto estratégico", afirma "Nenhum ponto estratégico cadastrado a menos de 200 m", o que pode ser falso. | Passar `null` ao `FormVisita` e mostrar "carregando" ou o erro no lugar da lista. | `frontend/src/agente/FormVisita.tsx` |
| M45 | No Windows com `core.autocrlf=true`, os arquivos do `frontend/` são gravados com CRLF e o `npm run format:check` (e o `make check`) falha em arquivos sem alteração. | Forçar `eol=lf` no `.gitattributes` para o código do frontend. | `.gitattributes` |

## Concluídas

| ID | Melhoria | Commit/PR |
|---|---|---|
| M10 | Migrations do schema e da view a partir de `docs/db/`, com teste das verificações de `03_testes.sql`. | este commit |
| M11 | `doc/db/` movido para `docs/db/`. | este commit |
| M31 | O frontend recalculava os motivos do setor; agora exibe a coluna `motivos` da view, que a F5 repassa (`e22a0ca`). | `3483685` |
| M32 | O `/plano-semana` mandava a mesma equipe de uma ponta a outra da cidade (round-robin); agora divide os setores por proximidade. | PR #4 (`dc3db08`) |
| M33 | O front usava o `ClienteHibrido` (API em parte, mock no resto); com todos os endpoints na F5, fala só com a API, e o mock fica para o `?mock`. | `15e48b2` |
| M1 | Licença MIT declarada em `LICENSE`. | este commit |
| M28 | Várias denúncias iguais no mesmo ponto (mesmo cidadão reenviando ou vários vizinhos) inflavam o contador `denuncias_pendentes`. O `POST /denuncias` agora não grava a denúncia se já existe uma `pendente` a até 30 m criada há menos de 24 h (responde `200` com `duplicada: true` e o id da existente), com lock por setor contra envios simultâneos, teto de 10 novas por setor por hora e honeypot. Correção: a denúncia hoje NÃO entra na fórmula de prioridade, só no contador `denuncias_pendentes` (a frase "infla a prioridade" estava errada). | branch `feat/denuncia-antiabuso` |
| M14 | `docker/postgres/init/20-denguard.sh` (e os demais `.sh`) vinham com CRLF no Windows e quebravam o init do Postgres; `.gitattributes` força `*.sh text eol=lf`. | branch `feat/denuncia-antiabuso` |
