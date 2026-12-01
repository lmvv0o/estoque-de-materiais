// =============================================================================
// openapi.ts: DESCRIÇÃO DA API para a documentação (Scalar, em /docs)
// Só documenta: mudar algo aqui NÃO muda o comportamento da API.
// Criou rota ou campo novo? Descreva aqui para aparecer no /docs.
// =============================================================================
const erro = {
  description: "Erro",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Erro" },
    },
  },
};

export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Estoque de materiais de laboratório",
    version: "1.0.0",
    description:
      "Registra entradas e saídas de materiais de consumo e calcula o saldo de cada item.\n\n" +
      "**Regras:** saldo = soma das entradas − soma das saídas; a quantidade é um inteiro maior que zero; " +
      "uma saída só é aceita se houver saldo suficiente.",
  },
  tags: [
    { name: "Materiais", description: "Cadastro de materiais e saldo atual" },
    { name: "Movimentações", description: "Entradas, saídas e histórico" },
  ],
  paths: {
    "/api/materiais": {
      get: {
        tags: ["Materiais"],
        summary: "Lista materiais com o saldo atual",
        responses: {
          "200": {
            description: "Materiais em ordem alfabética",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/MaterialComSaldo" } },
              },
            },
          },
        },
      },
      post: {
        tags: ["Materiais"],
        summary: "Cadastra um material",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/NovoMaterial" },
              example: { nome: "Fita isolante", unidade: "rolo" },
            },
          },
        },
        responses: {
          "201": {
            description: "Material criado (saldo inicial 0)",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/MaterialComSaldo" } },
            },
          },
          "400": { ...erro, description: "Nome ou unidade em branco" },
          "409": { ...erro, description: "Já existe material com esse nome" },
        },
      },
    },
    "/api/materiais/{id}": {
      delete: {
        tags: ["Materiais"],
        summary: "Apaga um material",
        description: "Apaga também todas as movimentações do material. Não pode ser desfeito.",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          "200": {
            description: "Material apagado",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["id", "movimentacoesApagadas"],
                  properties: {
                    id: { type: "integer", example: 5 },
                    movimentacoesApagadas: { type: "integer", example: 2 },
                  },
                },
              },
            },
          },
          "400": { ...erro, description: "id inválido" },
          "404": { ...erro, description: "Material não encontrado" },
        },
      },
    },
    "/api/movimentacoes": {
      get: {
        tags: ["Movimentações"],
        summary: "Histórico de movimentações",
        description: "Mais recentes primeiro. Use `materialId` para filtrar por material.",
        parameters: [
          {
            name: "materialId",
            in: "query",
            required: false,
            schema: { type: "integer" },
            description: "Mostra só as movimentações deste material",
          },
        ],
        responses: {
          "200": {
            description: "Lista de movimentações",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/Movimentacao" } },
              },
            },
          },
          "400": { ...erro, description: "materialId inválido" },
        },
      },
      post: {
        tags: ["Movimentações"],
        summary: "Registra uma entrada ou saída",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/NovaMovimentacao" },
              examples: {
                entrada: { value: { materialId: 1, tipo: "entrada", quantidade: 10 } },
                saida: { value: { materialId: 1, tipo: "saida", quantidade: 3, data: "2026-12-01" } },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Movimentação registrada",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Movimentacao" } },
            },
          },
          "400": { ...erro, description: "Tipo, quantidade ou data inválidos" },
          "404": { ...erro, description: "Material não encontrado" },
          "409": { ...erro, description: "Saldo insuficiente para a saída" },
        },
      },
    },
  },
  components: {
    schemas: {
      Erro: {
        type: "object",
        required: ["erro"],
        properties: { erro: { type: "string", example: "Saldo insuficiente" } },
      },
      NovoMaterial: {
        type: "object",
        required: ["nome", "unidade"],
        properties: {
          nome: { type: "string", example: "Pilha AA" },
          unidade: { type: "string", example: "caixa", description: "Ex.: unidade, caixa, rolo" },
        },
      },
      MaterialComSaldo: {
        type: "object",
        required: ["id", "nome", "unidade", "saldo", "movimentacoes"],
        properties: {
          id: { type: "integer", example: 1 },
          nome: { type: "string", example: "Pilha AA" },
          unidade: { type: "string", example: "caixa" },
          saldo: { type: "integer", example: 7 },
          movimentacoes: { type: "integer", example: 2, description: "Quantas movimentações o material tem" },
        },
      },
      NovaMovimentacao: {
        type: "object",
        required: ["materialId", "tipo", "quantidade"],
        properties: {
          materialId: { type: "integer", example: 1 },
          tipo: { type: "string", enum: ["entrada", "saida"] },
          quantidade: { type: "integer", minimum: 1, example: 10 },
          data: {
            type: "string",
            format: "date",
            description: "AAAA-MM-DD. Se omitida, usa a data de hoje.",
          },
        },
      },
      Movimentacao: {
        type: "object",
        required: ["id", "materialId", "materialNome", "unidade", "tipo", "quantidade", "data"],
        properties: {
          id: { type: "integer" },
          materialId: { type: "integer" },
          materialNome: { type: "string" },
          unidade: { type: "string" },
          tipo: { type: "string", enum: ["entrada", "saida"] },
          quantidade: { type: "integer" },
          data: { type: "string", format: "date" },
        },
      },
    },
  },
} as const;
