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

## Mapa do código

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
