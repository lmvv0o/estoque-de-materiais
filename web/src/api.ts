// =============================================================================
// api.ts: PONTE ENTRE A TELA E O SERVIDOR
// Toda chamada da tela para a API passa por aqui. Os tipos abaixo precisam
// ter os mesmos campos que o servidor devolve (server/src/estoque.ts).
// Campo novo no banco? Adicione também na interface correspondente aqui.
// =============================================================================
export type TipoMovimentacao = "entrada" | "saida"

export interface Material {
  id: number
  nome: string
  unidade: string
  saldo: number
  movimentacoes: number // quantas movimentações o material tem
}

export interface Movimentacao {
  id: number
  materialId: number
  materialNome: string
  unidade: string
  tipo: TipoMovimentacao
  quantidade: number
  data: string // AAAA-MM-DD
}

// Faz o fetch e, se a API responder erro, lança a mensagem { erro } dela.
// É essa mensagem que aparece no aviso vermelho (toast) da tela.
async function chamar<T>(rota: string, init?: RequestInit): Promise<T> {
  const resposta = await fetch(rota, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  })
  const corpo = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    throw new Error(corpo?.erro ?? `A API respondeu ${resposta.status}`)
  }
  return corpo as T
}

// [API] Uma função para cada rota do servidor (ver server/src/routes.ts).
export const api = {
  listarMateriais: () => chamar<Material[]>("/api/materiais"),

  criarMaterial: (dados: { nome: string; unidade: string }) =>
    chamar<Material>("/api/materiais", { method: "POST", body: JSON.stringify(dados) }),

  excluirMaterial: (id: number) =>
    chamar<{ id: number; movimentacoesApagadas: number }>(`/api/materiais/${id}`, {
      method: "DELETE",
    }),

  listarMovimentacoes: (materialId?: number) =>
    chamar<Movimentacao[]>(
      materialId === undefined ? "/api/movimentacoes" : `/api/movimentacoes?materialId=${materialId}`,
    ),

  registrarMovimentacao: (dados: {
    materialId: number
    tipo: TipoMovimentacao
    quantidade: number
    data: string
  }) => chamar<Movimentacao>("/api/movimentacoes", { method: "POST", body: JSON.stringify(dados) }),
}
