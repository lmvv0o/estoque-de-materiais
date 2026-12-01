// =============================================================================
// TESTES DAS REGRAS (rode com: bun run test)
// Cada teste usa um banco novo em memória, então um não interfere no outro.
// Mudou uma regra em estoque.ts? Rode os testes: o que quebrar mostra o impacto.
// =============================================================================
import { beforeEach, describe, expect, test } from "bun:test";
import type { Database } from "bun:sqlite";
import { abrirBanco } from "../src/db";
import {
  ErroEstoque,
  calcularSaldo,
  criarMaterial,
  excluirMaterial,
  listarMateriais,
  listarMovimentacoes,
  registrarMovimentacao,
} from "../src/estoque";

let db: Database;
let pilhaId: number;

beforeEach(() => {
  db = abrirBanco(":memory:", { seed: false });
  pilhaId = criarMaterial(db, { nome: "Pilha AA", unidade: "unidade" }).id;
});

function statusDoErro(fn: () => unknown): number | undefined {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErroEstoque) return e.status;
    throw e;
  }
  return undefined;
}

// [TESTE] O teste pedido no enunciado: entrada 10, saída 3, saldo 7, saída de 8 recusada.
describe("cenário do enunciado", () => {
  test("entrada 10, saída 3 → saldo 7; saída 8 é recusada e saldo continua 7", () => {
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "entrada", quantidade: 10 });
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "saida", quantidade: 3 });
    expect(calcularSaldo(db, pilhaId)).toBe(7);

    expect(() =>
      registrarMovimentacao(db, { materialId: pilhaId, tipo: "saida", quantidade: 8 }),
    ).toThrow("Saldo insuficiente");
    expect(calcularSaldo(db, pilhaId)).toBe(7);
    expect(listarMovimentacoes(db, pilhaId)).toHaveLength(2);
  });
});

describe("saldo", () => {
  test("material sem movimentações tem saldo 0", () => {
    expect(calcularSaldo(db, pilhaId)).toBe(0);
  });

  test("saída de exatamente o saldo deixa 0", () => {
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "entrada", quantidade: 5 });
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "saida", quantidade: 5 });
    expect(calcularSaldo(db, pilhaId)).toBe(0);
  });

  test("saída com saldo 0 retorna 409", () => {
    expect(
      statusDoErro(() =>
        registrarMovimentacao(db, { materialId: pilhaId, tipo: "saida", quantidade: 1 }),
      ),
    ).toBe(409);
  });

  test("listarMateriais traz o saldo de cada material", () => {
    const caboId = criarMaterial(db, { nome: "Cabo HDMI", unidade: "unidade" }).id;
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "entrada", quantidade: 4 });
    registrarMovimentacao(db, { materialId: caboId, tipo: "entrada", quantidade: 2 });
    const saldos = Object.fromEntries(listarMateriais(db).map((m) => [m.nome, m.saldo]));
    expect(saldos).toEqual({ "Cabo HDMI": 2, "Pilha AA": 4 });
  });
});

describe("validações", () => {
  test.each([0, -1, 2.5, Number.NaN])("quantidade %p é recusada com 400", (quantidade) => {
    expect(
      statusDoErro(() =>
        registrarMovimentacao(db, { materialId: pilhaId, tipo: "entrada", quantidade }),
      ),
    ).toBe(400);
    expect(calcularSaldo(db, pilhaId)).toBe(0);
  });

  test("quantidade em texto é recusada com 400", () => {
    expect(
      statusDoErro(() =>
        registrarMovimentacao(db, {
          materialId: pilhaId,
          tipo: "entrada",
          quantidade: "10" as unknown as number,
        }),
      ),
    ).toBe(400);
  });

  test("tipo inválido é recusado com 400", () => {
    expect(
      statusDoErro(() =>
        registrarMovimentacao(db, {
          materialId: pilhaId,
          tipo: "emprestimo" as "entrada",
          quantidade: 1,
        }),
      ),
    ).toBe(400);
  });

  test("material inexistente retorna 404", () => {
    expect(
      statusDoErro(() =>
        registrarMovimentacao(db, { materialId: 999, tipo: "entrada", quantidade: 1 }),
      ),
    ).toBe(404);
  });

  test("data inválida é recusada com 400", () => {
    expect(
      statusDoErro(() =>
        registrarMovimentacao(db, {
          materialId: pilhaId,
          tipo: "entrada",
          quantidade: 1,
          data: "ontem",
        }),
      ),
    ).toBe(400);
  });

  test("material com nome repetido retorna 409", () => {
    expect(statusDoErro(() => criarMaterial(db, { nome: "pilha aa", unidade: "caixa" }))).toBe(
      409,
    );
  });

  test("material sem nome ou unidade retorna 400", () => {
    expect(statusDoErro(() => criarMaterial(db, { nome: "  ", unidade: "caixa" }))).toBe(400);
    expect(statusDoErro(() => criarMaterial(db, { nome: "Fita", unidade: "" }))).toBe(400);
  });
});

describe("excluir material", () => {
  test("material sem movimentações some da lista", () => {
    const fitaId = criarMaterial(db, { nome: "Fita", unidade: "rolo" }).id;
    expect(excluirMaterial(db, fitaId)).toEqual({ id: fitaId, movimentacoesApagadas: 0 });
    expect(listarMateriais(db).map((m) => m.nome)).toEqual(["Pilha AA"]);
  });

  test("apaga junto as movimentações do material, sem mexer nas dos outros", () => {
    const caboId = criarMaterial(db, { nome: "Cabo HDMI", unidade: "unidade" }).id;
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "entrada", quantidade: 10 });
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "saida", quantidade: 3 });
    registrarMovimentacao(db, { materialId: caboId, tipo: "entrada", quantidade: 2 });

    expect(excluirMaterial(db, pilhaId).movimentacoesApagadas).toBe(2);
    expect(listarMovimentacoes(db).map((m) => m.materialNome)).toEqual(["Cabo HDMI"]);
    expect(calcularSaldo(db, caboId)).toBe(2);
  });

  test("listarMateriais informa quantas movimentações cada material tem", () => {
    registrarMovimentacao(db, { materialId: pilhaId, tipo: "entrada", quantidade: 1 });
    expect(listarMateriais(db)[0]?.movimentacoes).toBe(1);
  });

  test("material inexistente retorna 404", () => {
    expect(statusDoErro(() => excluirMaterial(db, 999))).toBe(404);
  });

  test("depois de apagar, o nome pode ser cadastrado de novo", () => {
    excluirMaterial(db, pilhaId);
    expect(criarMaterial(db, { nome: "Pilha AA", unidade: "caixa" }).nome).toBe("Pilha AA");
  });
});

describe("histórico", () => {
  test("filtra por material e ordena do mais recente para o mais antigo", () => {
    const caboId = criarMaterial(db, { nome: "Cabo HDMI", unidade: "unidade" }).id;
    registrarMovimentacao(db, {
      materialId: pilhaId,
      tipo: "entrada",
      quantidade: 1,
      data: "2026-01-01",
    });
    registrarMovimentacao(db, {
      materialId: pilhaId,
      tipo: "entrada",
      quantidade: 2,
      data: "2026-03-01",
    });
    registrarMovimentacao(db, {
      materialId: caboId,
      tipo: "entrada",
      quantidade: 3,
      data: "2026-02-01",
    });

    expect(listarMovimentacoes(db).map((m) => m.quantidade)).toEqual([2, 3, 1]);
    const daPilha = listarMovimentacoes(db, pilhaId);
    expect(daPilha.map((m) => m.quantidade)).toEqual([2, 1]);
    expect(daPilha[0]).toMatchObject({ materialNome: "Pilha AA", unidade: "unidade" });
  });
});
