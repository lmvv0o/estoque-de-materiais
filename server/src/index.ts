// =============================================================================
// index.ts: PONTO DE PARTIDA DO SERVIDOR (é ele que o "bun run dev" executa)
// Abre o banco e liga o servidor HTTP com as rotas de routes.ts.
// =============================================================================
import { join } from "node:path";
import { abrirBanco } from "./db";
import { criarRotas, fallback } from "./routes";

// [CONFIG] Onde fica o arquivo do banco (padrão: server/estoque.sqlite).
const caminhoBanco = process.env.DB_PATH ?? join(import.meta.dir, "..", "estoque.sqlite");
const db = abrirBanco(caminhoBanco);

const server = Bun.serve({
  // [CONFIG] Porta da API. Se mudar, mude também o proxy em web/vite.config.ts.
  port: Number(process.env.PORT ?? 3000),
  routes: criarRotas(db),
  fetch: fallback, // qualquer endereço que não existe → 404
});

console.log(`API em ${server.url}  ·  docs em ${server.url}docs  ·  banco: ${caminhoBanco}`);
