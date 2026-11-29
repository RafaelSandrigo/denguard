# Convenções

Projeto open source, apresentado em hackathon: o código precisa ser legível para quem chega agora.
Princípios: **Clean Code, SOLID, KISS**. Na dúvida, a solução mais simples que cumpre o requisito.

## Idioma

- **Vocabulário do domínio em pt-BR**, exatamente como em [doc/db/](../doc/db/): tabelas, colunas, valores de
  enum, rotas e campos JSON (`setores`, `cd_setor`, `pontos_estrategicos`, `/plano-semana`). São termos do
  programa de controle da dengue e o contrato público da API.
- Models e classes de domínio seguem o termo, no singular: `Setor`, `PontoEstrategico`, `Visita`, com
  `$table` explícito (o pluralizador do Laravel é em inglês).
- O restante do código (funções, métodos, variáveis, classes técnicas): **inglês** (`fetchHealthStatus`,
  `HttpClient`, `calculatePriority`).
- Documentação, comentários, mensagens de commit, textos da UI e mensagens de exceção: **pt-BR**.

## Estilo de código

- Funções de 4 a 20 linhas. Se passar, divida.
- Arquivos abaixo de 500 linhas. Divida por responsabilidade.
- Uma coisa por função; uma responsabilidade por módulo (SRP).
- Nomes específicos e únicos. Evite `data`, `handler`, `Manager`, `Helper`, `Util`.
  Prefira nomes que retornem menos de 5 resultados num `grep` no código.
- Tipos explícitos. PHP: tipos de parâmetro, retorno e propriedade em tudo; `array` documentado com
  PHPDoc de forma (`array<string, int>`). TypeScript: sem `any`; sem `Record<string, unknown>` quando o
  formato é conhecido.
- Sem duplicação: extraia a lógica comum para uma função ou módulo.
- Early return em vez de `if` aninhado. No máximo 2 níveis de indentação.
- Mensagens de exceção incluem o valor recebido e o formato esperado:
  `"lat inválida: 123.4; esperado número entre -90 e 90"`.

## Estrutura

- Siga a convenção do framework: Laravel no backend, React/Vite no frontend (ver [arquitetura.md](arquitetura.md)).
- Módulos pequenos e focados; nada de arquivos "deus".
- Caminhos previsíveis: controller em `app/Http/Controllers`, teste espelhando o caminho do código.

## Dependências

- Injete dependências por construtor ou parâmetro, nunca por estado global ou `new` dentro da lógica.
  No Laravel, use o container (type-hint no construtor); no React, props ou contexto.
- Bibliotecas de terceiros e APIs externas ficam atrás de uma interface fina do projeto
  (ex.: `HttpClient` no frontend). Trocar a biblioteca não deve tocar no resto do código.
- Antes de adicionar uma dependência, verifique se o framework já resolve. Toda dependência nova é
  justificada no PR.

## Comentários

- Escreva o **porquê**, não o quê. Nada de `// incrementa o contador` acima de `$i++`.
- Mantenha os comentários existentes ao refatorar: eles carregam intenção e origem.
- Funções e métodos públicos têm docblock com a intenção e um exemplo de uso:

  ```php
  /**
   * Encontra o setor censitário que contém o ponto, ou null se estiver fora do município.
   *
   * Exemplo: $locator->findSetorContaining(lat: -21.29, lon: -50.34)
   */
  ```

- Linha que existe por causa de um bug ou restrição externa cita a issue ou o SHA do commit.

## Testes

- Um comando roda tudo: **`make test`** (`make check` inclui lint e formatação).
- Backend: PHPUnit via `php artisan test`, em `backend/tests/` (`Feature/` para HTTP e banco, `Unit/`
  para lógica pura). Banco `denguard_test`, forçado pelo `phpunit.xml`.
- Frontend: Vitest, arquivos `*.test.ts(x)` ao lado do código.
- Toda função nova ganha teste. Todo bug corrigido ganha um teste de regressão, escrito antes da correção.
- I/O externo (API, banco externo, sistema de arquivos, e-mail) é substituído por **fakes nomeados**
  (`FakeHttpClient`, `FakeGeocoder`), em `backend/tests/Fakes/` ou `frontend/src/test/`. Nada de stubs inline.
  Para fila, e-mail e eventos do Laravel, use os fakes do framework (`Queue::fake()`, `Mail::fake()`).
- F.I.R.S.T.: rápidos, independentes (sem ordem entre testes), repetíveis (sem rede, sem relógio real),
  autovalidáveis (asserções, não `dump`) e escritos junto com o código.
- Nome do teste descreve o comportamento: `test_rejects_visita_outside_municipio`.

## Formatação

Use o formatador padrão de cada linguagem e não discuta estilo além dele:

- PHP: **Pint** (preset Laravel).
- TypeScript/React: **Prettier** (`frontend/.prettierrc.json`) + **oxlint**.

`make format` formata; `make lint` verifica.

## Logs

- Logs de depuração e observabilidade em **JSON estruturado** (o canal `stderr` usa o `JsonFormatter`).
  Passe o contexto como array, não interpolado na mensagem:

  ```php
  Log::info('visita.created', ['visita_id' => $visita->id, 'cd_setor' => $visita->cd_setor]);
  ```

- Nunca registre senhas, tokens ou dados pessoais.
- Texto simples só para saída de comandos voltada a pessoas (Artisan, scripts).

## Git e commits

- Mensagens em pt-BR, no imperativo e com escopo: `feat(api): registra visita com foto`.
  Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.
- Um assunto por commit. `make check` passando antes do commit.
- A documentação muda no mesmo commit que o código. Melhoria percebida e fora do escopo vai para
  [melhorias.md](melhorias.md) no mesmo commit.
