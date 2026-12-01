// =============================================================================
// estoque.ts: REGRAS DE NEGÓCIO (o "coração" do sistema)
// Tudo o que o enunciado pede está aqui:
//   - saldo = entradas − saídas ............ SALDO_SQL e calcularSaldo()
//   - quantidade inteira e maior que zero ... registrarMovimentacao()
//   - saída só com saldo suficiente ......... registrarMovimentacao()
// Não sabe HTTP nem tela: só recebe dados, valida e fala com o banco.
// =============================================================================
import type { Database } from "bun:sqlite";

// [REGRA] Tipos de movimentação aceitos. Para criar um novo tipo (ex.: "ajuste"),
// mude aqui, no CHECK da tabela (db.ts) e no botão da tela (MovimentacaoForm.tsx).
export type TipoMovimentacao = "entrada" | "saida";

export interface Material {
  id: number;
  nome: string;
  unidade: string;
}

export interface MaterialComSaldo extends Material {
  saldo: number;
  movimentacoes: number; // quantas movimentações o material tem (usado no aviso de excluir)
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

/**
 * Erro de regra de negócio, já com o status HTTP correspondente.
 * 400 = dado inválido · 404 = não encontrado · 409 = conflito (ex.: saldo insuficiente).
 * A mensagem (1º parâmetro) é o texto que aparece no aviso vermelho da tela.
 */
export class ErroEstoque extends Error {
  constructor(
    message: string,
    readonly status: 400 | 404 | 409,
  ) {
    super(message);
    this.name = "ErroEstoque";
  }
}

// [REGRA] CÁLCULO DO SALDO = soma das entradas − soma das saídas.
// Entrada soma (+quantidade), saída subtrai (−quantidade). O saldo NÃO é gravado
// no banco: é calculado toda vez a partir do histórico. COALESCE(..., 0) faz um
// material sem movimentações ter saldo 0 em vez de "vazio".
const SALDO_SQL = `COALESCE(SUM(CASE mv.tipo WHEN 'entrada' THEN mv.quantidade ELSE -mv.quantidade END), 0)`;

function hojeLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// [REGRA] Data precisa vir no formato AAAA-MM-DD e ser uma data que existe.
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

// [REGRA] Cadastro de material: nome e unidade obrigatórios, nome não pode repetir.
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

// Lista todos os materiais com o saldo de cada um (alimenta as etiquetas "Saldo atual").
// [REGRA] Ordem da lista: "ORDER BY m.nome" (alfabética). Troque para mudar a ordem.
export function listarMateriais(db: Database): MaterialComSaldo[] {
  return db
    .query(
      `SELECT m.id, m.nome, m.unidade, ${SALDO_SQL} AS saldo, COUNT(mv.id) AS movimentacoes
         FROM materiais m
         LEFT JOIN movimentacoes mv ON mv.material_id = m.id
        GROUP BY m.id
        ORDER BY m.nome COLLATE NOCASE`,
    )
    .all() as MaterialComSaldo[];
}

// [REGRA] EXCLUIR MATERIAL: apaga o material E todas as movimentações dele.
//   As duas exclusões ficam na mesma transação: ou apaga tudo, ou nada.
//   Para BLOQUEAR a exclusão de material com histórico, troque o primeiro DELETE por:
//   if (contagem > 0) throw new ErroEstoque("Material tem movimentações", 409);
export function excluirMaterial(
  db: Database,
  id: number,
): { id: number; movimentacoesApagadas: number } {
  const excluir = db.transaction(() => {
    if (!buscarMaterial(db, id)) throw new ErroEstoque("Material não encontrado", 404);
    const { changes } = db.run("DELETE FROM movimentacoes WHERE material_id = ?", [id]);
    db.run("DELETE FROM materiais WHERE id = ?", [id]);
    return { id, movimentacoesApagadas: changes };
  });
  return excluir.immediate();
}

// Saldo de UM material (usa a mesma fórmula SALDO_SQL lá de cima).
export function calcularSaldo(db: Database, materialId: number): number {
  const linha = db
    .query(`SELECT ${SALDO_SQL} AS saldo FROM movimentacoes mv WHERE mv.material_id = ?`)
    .get(materialId) as { saldo: number };
  return linha.saldo;
}

// -----------------------------------------------------------------------------
// REGISTRAR ENTRADA OU SAÍDA: a função mais importante do projeto.
// Ordem: valida tipo → valida quantidade → valida material → valida data
//        → (se for saída) confere saldo → grava no banco.
// -----------------------------------------------------------------------------
export function registrarMovimentacao(db: Database, input: NovaMovimentacao): Movimentacao {
  const { materialId, tipo, quantidade } = input;

  // [REGRA] Tipo só pode ser "entrada" ou "saida".
  if (tipo !== "entrada" && tipo !== "saida") {
    throw new ErroEstoque('Tipo deve ser "entrada" ou "saida"', 400);
  }
  // [REGRA] QUANTIDADE: precisa ser número inteiro e maior que zero.
  //   Number.isInteger → bloqueia 2.5 · quantidade <= 0 → bloqueia 0 e negativos.
  //   Mudou essa regra (ex.: limite máximo de 100)? Mude também o CHECK em db.ts
  //   e o "qtdValida" em web/src/components/MovimentacaoForm.tsx.
  if (typeof quantidade !== "number" || !Number.isInteger(quantidade) || quantidade <= 0) {
    throw new ErroEstoque("Quantidade deve ser um número inteiro maior que zero", 400);
  }
  if (typeof materialId !== "number" || !Number.isInteger(materialId)) {
    throw new ErroEstoque("Material inválido", 400);
  }
  // [REGRA] Data: se não vier, usa a de hoje.
  const data = input.data === undefined || input.data === "" ? hojeLocal() : validarData(input.data);

  // Leitura do saldo + inserção na mesma transação (IMMEDIATE trava a escrita),
  // para duas saídas simultâneas não passarem ambas pela checagem.
  const registrar = db.transaction(() => {
    const material = buscarMaterial(db, materialId);
    if (!material) throw new ErroEstoque("Material não encontrado", 404);

    // [REGRA] SALDO SUFICIENTE: saída só passa se quantidade <= saldo atual.
    //   Ex.: saldo 7, pedir 8 → erro 409 e NADA é gravado (saldo continua 7).
    //   "quantidade > saldo" permite zerar o estoque; para exigir sobra mínima,
    //   troque por "quantidade > saldo - MINIMO".
    if (tipo === "saida") {
      const saldo = calcularSaldo(db, materialId);
      if (quantidade > saldo) {
        throw new ErroEstoque(
          `Saldo insuficiente: o estoque de ${material.nome} é ${saldo} e a saída pedida é ${quantidade}`,
          409,
        );
      }
    }

    // [BANCO] Grava a movimentação. Coluna nova na tabela? Inclua aqui também.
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

// HISTÓRICO: lista as movimentações, com filtro opcional por material.
export function listarMovimentacoes(db: Database, materialId?: number): Movimentacao[] {
  // [REGRA] FILTRO POR MATERIAL: sem materialId traz tudo; com ele, só daquele material.
  const filtro = materialId === undefined ? "" : "WHERE mv.material_id = ?";
  const params = materialId === undefined ? [] : [materialId];
  return db
    .query(
      `SELECT mv.id, mv.material_id AS materialId, m.nome AS materialNome, m.unidade,
              mv.tipo, mv.quantidade, mv.data
         FROM movimentacoes mv
         JOIN materiais m ON m.id = mv.material_id
         ${filtro}
        ORDER BY mv.data DESC, mv.id DESC`, // [REGRA] mais recente primeiro (DESC). ASC = mais antigo primeiro.
    )
    .all(...params) as Movimentacao[];
}
