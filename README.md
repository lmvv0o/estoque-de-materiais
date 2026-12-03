# Estoque de materiais de laboratório

Registra entradas e saídas de materiais de consumo (cabos, pilhas…) e mostra quanto resta de cada item.

![Tela do app: formulário de movimentação, saldo atual por material e histórico com filtro](docs/tela.png)

- `server/`: API em Bun + TypeScript + SQLite (`bun:sqlite`, arquivo `server/estoque.sqlite`), documentação no Scalar
- `web/`: React + Vite + Tailwind CSS + shadcn/ui

## Integrantes

- Carlos Eduardo Passos Silva
- Cauan Alexandre Medeiros Pontes
- Eduardo Micael Saraiva Maia
- Joaquim Camillo Pereira Neto
- Jósimo Ronnyer Amaral Martins
- Lucas Gabriel Barreto Oliveira
- Pedro Henrique Correia de Oliveira
- Ruan Moreira Ferreira

## Pré-requisitos

- [Bun](https://bun.sh) 1.2.3 ou mais novo (testado com o 1.4.5). Para instalar:

  ```sh
  # Windows (PowerShell)
  powershell -c "irm bun.sh/install.ps1 | iex"

  # macOS ou Linux
  curl -fsSL https://bun.sh/install | bash
  ```

- Git, para clonar o repositório.

Não precisa instalar banco de dados: o SQLite já vem dentro do Bun, e o arquivo
do banco é criado sozinho na primeira vez que a API liga.

## Rodar

```sh
bun install      # instala server e web (workspaces)
bun run dev      # API em :3000 e site em http://localhost:5173
bun run test     # testes da API
```

A documentação interativa da API fica em <http://localhost:3000/docs>.

## Testar o enunciado

**Na tela** (com `bun run dev` ligado, em <http://localhost:5173>):

1. Escolha **Pilha AA**, deixe em **Entrada**, digite **10** e registre. O saldo vai para 10.
2. Mude para **Saída**, digite **3** e registre. O saldo vai para 7.
3. Saída de **8**: a tela avisa que só há 7 e o servidor recusa com
   "Saldo insuficiente". O saldo continua 7.
4. No **Histórico**, filtre por Pilha AA para ver só as movimentações dela.

**Automático:** o mesmo cenário está em `server/tests/estoque.test.ts`
("entrada 10, saída 3 → saldo 7; saída 8 é recusada e saldo continua 7").
`bun run test` roda esse teste e os outros (28 no total).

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
