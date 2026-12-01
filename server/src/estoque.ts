import type { Database } from "bun:sqlite";

export type TipoMovimentacao = "entrada" | "saida";

export interface Material {
  id: number;
  nome: string;
  unidade: string;
}

export interface MaterialComSaldo extends Material {
  saldo: number;
}

export interface Movimentacao {
  id: number;
  materialId: number;
  materialNome: string;
  unidade: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  data: string; // AAAA-MM-DD
}

export interface NovaMovimentacao {
  materialId: number;
  tipo: TipoMovimentacao;
  quantidade: number;
  data?: string;
}

/** Erro de regra de negócio, já com o status HTTP correspondente. */
export class ErroEstoque extends Error {
  constructor(
    message: string,
    readonly status: 400 | 404 | 409,
  ) {
    super(message);
    this.name = "ErroEstoque";
  }
}

// Expressão do saldo: soma das entradas menos soma das saídas.
const SALDO_SQL = `COALESCE(SUM(CASE mv.tipo WHEN 'entrada' THEN mv.quantidade ELSE -mv.quantidade END), 0)`;

function hojeLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function validarData(data: unknown): string {
  if (typeof data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    throw new ErroEstoque("Data inválida (use AAAA-MM-DD)", 400);
  }
  const d = new Date(`${data}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== data) {
    throw new ErroEstoque("Data inválida (use AAAA-MM-DD)", 400);
  }
  return data;
}

function textoObrigatorio(valor: unknown, campo: string): string {
  if (typeof valor !== "string" || valor.trim() === "") {
    throw new ErroEstoque(`${campo} é obrigatório`, 400);
  }
  return valor.trim();
}

export function buscarMaterial(db: Database, id: number): Material | null {
  return db.query("SELECT id, nome, unidade FROM materiais WHERE id = ?").get(id) as Material | null;
}

export function criarMaterial(db: Database, input: { nome: unknown; unidade: unknown }): Material {
  const nome = textoObrigatorio(input.nome, "Nome");
  const unidade = textoObrigatorio(input.unidade, "Unidade");
  try {
    return db
      .query("INSERT INTO materiais (nome, unidade) VALUES (?, ?) RETURNING id, nome, unidade")
      .get(nome, unidade) as Material;
  } catch (e) {
    if (e instanceof Error && e.message.includes("UNIQUE")) {
      throw new ErroEstoque(`Já existe um material chamado "${nome}"`, 409);
    }
    throw e;
  }
}

export function listarMateriais(db: Database): MaterialComSaldo[] {
  return db
    .query(
      `SELECT m.id, m.nome, m.unidade, ${SALDO_SQL} AS saldo
         FROM materiais m
         LEFT JOIN movimentacoes mv ON mv.material_id = m.id
        GROUP BY m.id
        ORDER BY m.nome COLLATE NOCASE`,
    )
    .all() as MaterialComSaldo[];
}

export function calcularSaldo(db: Database, materialId: number): number {
  const linha = db
    .query(`SELECT ${SALDO_SQL} AS saldo FROM movimentacoes mv WHERE mv.material_id = ?`)
    .get(materialId) as { saldo: number };
  return linha.saldo;
}

export function registrarMovimentacao(db: Database, input: NovaMovimentacao): Movimentacao {
  const { materialId, tipo, quantidade } = input;

  if (tipo !== "entrada" && tipo !== "saida") {
    throw new ErroEstoque('Tipo deve ser "entrada" ou "saida"', 400);
  }
  if (typeof quantidade !== "number" || !Number.isInteger(quantidade) || quantidade <= 0) {
    throw new ErroEstoque("Quantidade deve ser um número inteiro maior que zero", 400);
  }
  if (typeof materialId !== "number" || !Number.isInteger(materialId)) {
    throw new ErroEstoque("Material inválido", 400);
  }
  const data = input.data === undefined || input.data === "" ? hojeLocal() : validarData(input.data);

  // Leitura do saldo + inserção na mesma transação (IMMEDIATE trava a escrita),
  // para duas saídas simultâneas não passarem ambas pela checagem.
  const registrar = db.transaction(() => {
    const material = buscarMaterial(db, materialId);
    if (!material) throw new ErroEstoque("Material não encontrado", 404);

    if (tipo === "saida") {
      const saldo = calcularSaldo(db, materialId);
      if (quantidade > saldo) {
        throw new ErroEstoque(
          `Saldo insuficiente: o estoque de ${material.nome} é ${saldo} e a saída pedida é ${quantidade}`,
          409,
        );
      }
    }

    const { id } = db
      .query(
        "INSERT INTO movimentacoes (material_id, tipo, quantidade, data) VALUES (?, ?, ?, ?) RETURNING id",
      )
      .get(materialId, tipo, quantidade, data) as { id: number };

    return {
      id,
      materialId,
      materialNome: material.nome,
      unidade: material.unidade,
      tipo,
      quantidade,
      data,
    } satisfies Movimentacao;
  });

  return registrar.immediate();
}

export function listarMovimentacoes(db: Database, materialId?: number): Movimentacao[] {
  const filtro = materialId === undefined ? "" : "WHERE mv.material_id = ?";
  const params = materialId === undefined ? [] : [materialId];
  return db
    .query(
      `SELECT mv.id, mv.material_id AS materialId, m.nome AS materialNome, m.unidade,
              mv.tipo, mv.quantidade, mv.data
         FROM movimentacoes mv
         JOIN materiais m ON m.id = mv.material_id
         ${filtro}
        ORDER BY mv.data DESC, mv.id DESC`,
    )
    .all(...params) as Movimentacao[];
}
