// =============================================================================
// routes.ts: ROTAS DA API (os "endereços" que a tela chama)
// Cada rota só lê o pedido HTTP, chama a função de estoque.ts e devolve JSON.
// As regras NÃO ficam aqui: ficam em estoque.ts.
// Mexa aqui para: criar uma rota nova (ex.: DELETE), mudar um endereço.
// =============================================================================
import type { Database } from "bun:sqlite";
import {
  ErroEstoque,
  criarMaterial,
  excluirMaterial,
  listarMateriais,
  listarMovimentacoes,
  registrarMovimentacao,
  type NovaMovimentacao,
} from "./estoque";
import { openapi } from "./openapi";

const SCALAR_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Estoque de materiais — API</title>
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`;

function erro(mensagem: string, status: number): Response {
  return Response.json({ erro: mensagem }, { status });
}

async function lerJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const corpo = await req.json();
    if (corpo && typeof corpo === "object" && !Array.isArray(corpo)) {
      return corpo as Record<string, unknown>;
    }
  } catch {
    // cai no erro abaixo
  }
  throw new ErroEstoque("Corpo da requisição deve ser um objeto JSON", 400);
}

/**
 * Envolve um handler convertendo ErroEstoque em resposta JSON com o status certo.
 * É por isso que um "throw new ErroEstoque(...)" em estoque.ts vira { erro: "..." } aqui.
 */
function tratar<R extends Request>(handler: (req: R) => Response | Promise<Response>) {
  return async (req: R): Promise<Response> => {
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof ErroEstoque) return erro(e.message, e.status);
      console.error(e);
      return erro("Erro interno", 500);
    }
  };
}

// [API] Tabela de rotas: "endereço": { MÉTODO: função }.
// Rota nova = nova chave aqui + função em estoque.ts + (opcional) descrição em openapi.ts.
export function criarRotas(db: Database) {
  return {
    "/api/materiais": {
      // [API] GET /api/materiais → lista materiais com saldo
      GET: tratar(() => Response.json(listarMateriais(db))),
      // [API] POST /api/materiais → cadastra material { nome, unidade }
      POST: tratar(async (req) => {
        const corpo = await lerJson(req);
        const material = criarMaterial(db, { nome: corpo.nome, unidade: corpo.unidade });
        return Response.json({ ...material, saldo: 0, movimentacoes: 0 }, { status: 201 });
      }),
    },

    "/api/materiais/:id": {
      // [API] DELETE /api/materiais/5 → apaga o material 5 e as movimentações dele
      DELETE: tratar((req: Bun.BunRequest<"/api/materiais/:id">) => {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) throw new ErroEstoque("id inválido", 400);
        return Response.json(excluirMaterial(db, id));
      }),
    },

    "/api/movimentacoes": {
      // [API] GET /api/movimentacoes?materialId=1 → histórico (materialId é opcional)
      GET: tratar((req) => {
        const param = new URL(req.url).searchParams.get("materialId");
        if (param === null || param === "") return Response.json(listarMovimentacoes(db));
        const materialId = Number(param);
        if (!Number.isInteger(materialId)) throw new ErroEstoque("materialId inválido", 400);
        return Response.json(listarMovimentacoes(db, materialId));
      }),
      // [API] POST /api/movimentacoes → registra { materialId, tipo, quantidade, data? }
      POST: tratar(async (req) => {
        const corpo = await lerJson(req);
        const movimentacao = registrarMovimentacao(db, corpo as unknown as NovaMovimentacao);
        return Response.json(movimentacao, { status: 201 });
      }),
    },

    // [API] Documentação: /docs abre o Scalar, que lê a descrição em /openapi.json.
    "/openapi.json": { GET: () => Response.json(openapi) },
    "/docs": {
      GET: () => new Response(SCALAR_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } }),
    },
  };
}

export function fallback(): Response {
  return erro("Rota não encontrada", 404);
}
