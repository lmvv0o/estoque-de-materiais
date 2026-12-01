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
