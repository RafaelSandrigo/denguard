# Documentação do Denguard

Comece pelo [README da raiz](../README.md) para subir o ambiente. Depois:

| Documento | Quando ler |
|---|---|
| [arquitetura.md](arquitetura.md) | Para entender a stack, as camadas e onde cada coisa fica. |
| [convencoes.md](convencoes.md) | Antes de escrever código: estilo, testes, comentários, logs, commits. |
| [db/](db/) | Schema SQL, view `prioridade_setor`, verificações e contrato da API. |
| [adr/](adr/) | Para saber por que uma decisão foi tomada (e antes de revertê-la). |
| [melhorias.md](melhorias.md) | Para registrar ou escolher uma melhoria pendente. |

## Como manter a documentação

- **Uma fonte por assunto.** Não repita conteúdo entre arquivos: aponte com um link.
- **Direta.** Frases curtas, listas e tabelas. O que o leitor precisa para agir, não o histórico.
- **Junto com o código.** Toda mudança de comportamento, comando ou estrutura atualiza a doc no mesmo commit.
- **Decisão nova ou revertida** ganha um ADR em `docs/adr/` (modelo em [adr/README.md](adr/README.md)).
- **Melhoria percebida e fora do escopo** vai para [melhorias.md](melhorias.md) no mesmo commit.
