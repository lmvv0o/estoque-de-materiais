import { afterAll, beforeAll, expect, test } from "bun:test";
import type { Server } from "bun";
import { abrirBanco } from "../src/db";
import { criarRotas, fallback } from "../src/routes";

let server: Server<undefined>;
let base: string;

beforeAll(() => {
  const db = abrirBanco(":memory:", { seed: false });
  server = Bun.serve({ port: 0, routes: criarRotas(db), fetch: fallback });
  base = server.url.origin;
});

afterAll(() => server.stop(true));

const post = (rota: string, corpo: unknown) =>
  fetch(base + rota, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });

const saldoDe = async (id: number) => {
  const materiais = (await (await fetch(base + "/api/materiais")).json()) as Array<{
    id: number;
    saldo: number;
  }>;
  return materiais.find((m) => m.id === id)?.saldo;
};

test("cenário do enunciado via HTTP: 10 − 3 = 7, saída de 8 recusada", async () => {
  const criado = await post("/api/materiais", { nome: "Pilha AA", unidade: "unidade" });
  expect(criado.status).toBe(201);
  const { id } = (await criado.json()) as { id: number };

  expect((await post("/api/movimentacoes", { materialId: id, tipo: "entrada", quantidade: 10 })).status).toBe(201);
  expect((await post("/api/movimentacoes", { materialId: id, tipo: "saida", quantidade: 3 })).status).toBe(201);
  expect(await saldoDe(id)).toBe(7);

  const recusada = await post("/api/movimentacoes", { materialId: id, tipo: "saida", quantidade: 8 });
  expect(recusada.status).toBe(409);
  expect(((await recusada.json()) as { erro: string }).erro).toContain("Saldo insuficiente");
  expect(await saldoDe(id)).toBe(7);

  const historico = (await (await fetch(`${base}/api/movimentacoes?materialId=${id}`)).json()) as unknown[];
  expect(historico).toHaveLength(2);
});

test("DELETE /api/materiais/:id apaga o material e responde 404 na 2ª vez", async () => {
  const criado = await post("/api/materiais", { nome: "Fita", unidade: "rolo" });
  const { id } = (await criado.json()) as { id: number };

  const apagado = await fetch(`${base}/api/materiais/${id}`, { method: "DELETE" });
  expect(apagado.status).toBe(200);
  expect(await apagado.json()).toEqual({ id, movimentacoesApagadas: 0 });
  expect(await saldoDe(id)).toBeUndefined();

  const deNovo = await fetch(`${base}/api/materiais/${id}`, { method: "DELETE" });
  expect(deNovo.status).toBe(404);
});

test("DELETE com id que não é número retorna 400", async () => {
  expect((await fetch(`${base}/api/materiais/abc`, { method: "DELETE" })).status).toBe(400);
});

test("JSON inválido retorna 400", async () => {
  const r = await fetch(base + "/api/movimentacoes", { method: "POST", body: "{nada" });
  expect(r.status).toBe(400);
});

test("materialId inválido no filtro retorna 400", async () => {
  expect((await fetch(base + "/api/movimentacoes?materialId=abc")).status).toBe(400);
});

test("rota desconhecida retorna 404 em JSON", async () => {
  const r = await fetch(base + "/api/nada");
  expect(r.status).toBe(404);
  expect(await r.json()).toEqual({ erro: "Rota não encontrada" });
});

test("openapi.json e /docs respondem", async () => {
  const spec = (await (await fetch(base + "/openapi.json")).json()) as { openapi: string };
  expect(spec.openapi).toBe("3.1.0");
  const docs = await fetch(base + "/docs");
  expect(docs.headers.get("content-type")).toContain("text/html");
});
