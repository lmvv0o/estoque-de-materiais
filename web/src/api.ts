export type TipoMovimentacao = "entrada" | "saida"

export interface Material {
  id: number
  nome: string
  unidade: string
  saldo: number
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

export const api = {
  listarMateriais: () => chamar<Material[]>("/api/materiais"),

  criarMaterial: (dados: { nome: string; unidade: string }) =>
    chamar<Material>("/api/materiais", { method: "POST", body: JSON.stringify(dados) }),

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
