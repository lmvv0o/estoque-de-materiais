// =============================================================================
// db.ts: BANCO DE DADOS (SQLite)
// Cria o arquivo estoque.sqlite, as tabelas e os materiais iniciais.
// Mexa aqui para: adicionar/remover coluna, mudar os materiais de exemplo.
// ATENÇÃO: o banco só é criado na 1ª vez. Mudou uma tabela? Apague o arquivo
// server/estoque.sqlite e rode de novo para ele ser recriado.
// =============================================================================
import { Database } from "bun:sqlite";

// [BANCO] Estrutura das tabelas. Nova coluna (ex.: "observacao TEXT") entra aqui
// e depois em estoque.ts (INSERT e SELECT) e no formulário da tela.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS materiais (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  nome     TEXT NOT NULL UNIQUE COLLATE NOCASE,  -- [BANCO] nome não pode repetir (ignora maiúsc./minúsc.)
  unidade  TEXT NOT NULL                         -- ex.: unidade, caixa, rolo
);

CREATE TABLE IF NOT EXISTS movimentacoes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  material_id INTEGER NOT NULL REFERENCES materiais(id),           -- qual material
  tipo        TEXT    NOT NULL CHECK (tipo IN ('entrada', 'saida')), -- [BANCO] tipos permitidos
  quantidade  INTEGER NOT NULL CHECK (quantidade > 0),              -- [BANCO] trava "maior que zero" no próprio banco
  data        TEXT    NOT NULL                                      -- formato AAAA-MM-DD
);

CREATE INDEX IF NOT EXISTS idx_movimentacoes_material ON movimentacoes(material_id);
`;

// [BANCO] Materiais que já vêm cadastrados quando o banco é criado do zero.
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

  // Só insere os materiais iniciais se a tabela estiver vazia.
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
