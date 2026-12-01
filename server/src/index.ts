import { join } from "node:path";
import { abrirBanco } from "./db";
import { criarRotas, fallback } from "./routes";

const caminhoBanco = process.env.DB_PATH ?? join(import.meta.dir, "..", "estoque.sqlite");
const db = abrirBanco(caminhoBanco);

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  routes: criarRotas(db),
  fetch: fallback,
});

console.log(`API em ${server.url}  ·  docs em ${server.url}docs  ·  banco: ${caminhoBanco}`);
