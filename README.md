# Estoque de materiais de laboratório

Registra entradas e saídas de materiais de consumo (cabos, pilhas…) e mostra quanto resta de cada item.

- `server/`: API em Bun + TypeScript + SQLite (`bun:sqlite`, arquivo `server/estoque.sqlite`), documentação no Scalar
- `web/`: React + Vite + Tailwind CSS + shadcn/ui

## Rodar

```sh
bun install      # instala server e web (workspaces)
bun run dev      # API em :3000 e site em http://localhost:5173
bun run test     # testes da API
```

A documentação interativa da API fica em <http://localhost:3000/docs>.

## Regras

- Saldo = soma das entradas − soma das saídas (calculado, não armazenado).
- A quantidade é um número inteiro maior que zero.
- Uma saída só é aceita se houver saldo suficiente (HTTP 409 caso contrário). A checagem e a gravação acontecem na mesma transação.

## Mapa do código (para alterar no quadro)

Os pontos importantes têm comentários com etiquetas. No VS Code, aperte
**Ctrl+Shift+F** e busque a etiqueta para achar todos os pontos daquele tipo:

| Etiqueta   | O que marca                                          |
| ---------- | ---------------------------------------------------- |
| `[REGRA]`  | regras de negócio (saldo, quantidade, filtro, ordem) |
| `[BANCO]`  | tabelas, colunas e materiais iniciais                |
| `[API]`    | rotas que a tela chama                               |
| `[TELA]`   | partes da tela, textos e campos                      |
| `[ESTILO]` | cores, fonte e tamanhos                              |
| `[CONFIG]` | portas e caminho do banco                            |

### Caminho de um registro

```
Tela (MovimentacaoForm.tsx) → api.ts → routes.ts → estoque.ts → banco (db.ts)
```

A regra de verdade fica em `server/src/estoque.ts`. A tela só repete algumas
validações para ajudar o usuário.

### Ideias

| Pedido                                        | Onde mexer                                                                                                                                                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mudar a regra da quantidade (ex.: máximo 100) | `estoque.ts` → `registrarMovimentacao` (`[REGRA] QUANTIDADE`) **e** `MovimentacaoForm.tsx` → `qtdValida` **e** o `CHECK` em `db.ts`                                                            |
| Mudar a regra do saldo suficiente             | `estoque.ts` → `[REGRA] SALDO SUFICIENTE`                                                                                                                                                      |
| Mudar como o saldo é calculado                | `estoque.ts` → `SALDO_SQL`                                                                                                                                                                     |
| Mudar a mensagem de erro                      | `estoque.ts` → texto dentro de `new ErroEstoque("...")`                                                                                                                                        |
| Ordem do histórico (antigo primeiro)          | `estoque.ts` → `listarMovimentacoes`, troque `DESC` por `ASC`                                                                                                                                  |
| Ordem dos materiais                           | `estoque.ts` → `listarMateriais`, `ORDER BY`                                                                                                                                                   |
| Novo campo (ex.: observação)                  | 1. coluna em `db.ts` · 2. `INSERT`/`SELECT` em `estoque.ts` · 3. interface em `api.ts` · 4. campo em `MovimentacaoForm.tsx` · 5. coluna em `Historico.tsx` · 6. apague `server/estoque.sqlite` |
| Nova coluna no histórico                      | `Historico.tsx` → `<TableHead>` + `<TableCell>`                                                                                                                                                |
| Aviso de estoque baixo                        | `SaldoPrateleira.tsx` → `const vazio = m.saldo === 0`                                                                                                                                          |
| Materiais iniciais                            | `db.ts` → `MATERIAIS_INICIAIS` (apague `server/estoque.sqlite` depois)                                                                                                                         |
| Novo tipo de movimentação                     | `TipoMovimentacao` em `estoque.ts` e `api.ts` + `CHECK` em `db.ts` + botão em `MovimentacaoForm.tsx`                                                                                           |
| Cores                                         | `web/src/index.css` → bloco `:root`                                                                                                                                                            |
| Textos e títulos da tela                      | `App.tsx` (cabeçalho) e cada componente em `web/src/components/`                                                                                                                               |
| Porta da API                                  | `server/src/index.ts` **e** proxy em `web/vite.config.ts`                                                                                                                                      |

Depois de mudar uma regra, rode `bun run test` para ver se algo quebrou.
