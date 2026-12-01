import { Database } from "bun:sqlite";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS materiais (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  nome     TEXT NOT NULL UNIQUE COLLATE NOCASE,
  unidade  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS movimentacoes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  material_id INTEGER NOT NULL REFERENCES materiais(id),
  tipo        TEXT    NOT NULL CHECK (tipo IN ('entrada', 'saida')),
  quantidade  INTEGER NOT NULL CHECK (quantidade > 0),
  data        TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_movimentacoes_material ON movimentacoes(material_id);
`;

const MATERIAIS_INICIAIS: Array<[nome: string, unidade: string]> = [
  ["Cabo HDMI", "unidade"],
  ["Cabo USB-C", "unidade"],
  ["Pilha AA", "caixa"],
  ["Pilha AAA", "caixa"],
];

export function abrirBanco(caminho: string, opcoes: { seed?: boolean } = {}): Database {
  const db = new Database(caminho, { create: true, strict: true });
  db.run("PRAGMA foreign_keys = ON");
  db.run("PRAGMA journal_mode = WAL");
  db.run(SCHEMA);

  if (opcoes.seed ?? true) {
    const { total } = db.query("SELECT COUNT(*) AS total FROM materiais").get() as {
      total: number;
    };
    if (total === 0) {
      const inserir = db.prepare("INSERT INTO materiais (nome, unidade) VALUES (?, ?)");
      db.transaction(() => {
        for (const [nome, unidade] of MATERIAIS_INICIAIS) inserir.run(nome, unidade);
      })();
    }
  }

  return db;
}
