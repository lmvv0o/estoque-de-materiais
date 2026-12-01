// =============================================================================
// App.tsx: A PÁGINA INTEIRA (monta as 3 partes da tela e guarda os dados)
//   ┌ cabeçalho: título + botão "Novo material"
//   ├ esquerda:  formulário "Registrar movimentação" ... MovimentacaoForm.tsx
//   └ direita:   "Saldo atual" (etiquetas) ............ SaldoPrateleira.tsx
//                "Histórico" (tabela + filtro) ......... Historico.tsx
// =============================================================================
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { api, type Material, type Movimentacao } from "@/api"
import { ExcluirMaterialDialog } from "@/components/ExcluirMaterialDialog"
import { Historico } from "@/components/Historico"
import { MovimentacaoForm } from "@/components/MovimentacaoForm"
import { NovoMaterialDialog } from "@/components/NovoMaterialDialog"
import { SaldoPrateleira } from "@/components/SaldoPrateleira"
import { Toaster } from "@/components/ui/sonner"

export default function App() {
  // [TELA] ESTADO DA PÁGINA: os dados que a tela mostra.
  const [materiais, setMateriais] = useState<Material[]>([])
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([])
  const [materialId, setMaterialId] = useState<number | null>(null) // material do formulário
  const [filtroId, setFiltroId] = useState<number | null>(null) // filtro do histórico
  const [paraExcluir, setParaExcluir] = useState<Material | null>(null) // confirmação aberta

  // [TELA] Busca materiais (com saldo) e histórico na API. Roda ao abrir a página,
  // ao trocar o filtro e depois de cada registro. É o que "atualiza" a tela.
  const carregar = useCallback(async () => {
    try {
      const [mats, movs] = await Promise.all([
        api.listarMateriais(),
        api.listarMovimentacoes(filtroId ?? undefined),
      ])
      setMateriais(mats)
      setMovimentacoes(movs)
    } catch (e) {
      toast.error(`Não foi possível carregar os dados: ${(e as Error).message}`)
    }
  }, [filtroId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  // Clicar numa etiqueta escolhe o material no formulário e filtra o histórico.
  function selecionar(id: number) {
    setMaterialId(id)
    setFiltroId(id)
  }

  // [TELA] Depois de apagar: tira o material do formulário e do filtro, se estava lá.
  function aposExcluir(id: number) {
    if (materialId === id) setMaterialId(null)
    if (filtroId === id) setFiltroId(null) // trocar o filtro já recarrega a tela
    else void carregar()
  }

  return (
    <>
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
        {/* [TELA] CABEÇALHO: título, subtítulo e botão "Novo material" */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-foreground/15 pb-6">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight font-heading sm:text-5xl">
              Estoque do laboratório
            </h1>
            {/* [ESTILO] Subtítulo fica na Nunito (font-heading), não em Helvetica */}
            <p className="mt-1 font-heading text-muted-foreground">
              Registre o que entra e o que sai do almoxarifado.
            </p>
          </div>
          <NovoMaterialDialog
            onCriado={(m) => {
              setMaterialId(m.id)
              void carregar()
            }}
          />
        </header>

        {/* [ESTILO] LAYOUT: 2 colunas no computador (21rem p/ o formulário + resto),
            1 coluna no celular. "lg:" = só em telas grandes.
            "lg:items-stretch" faz as duas colunas terem a mesma altura no computador. */}
        <div className="grid items-start gap-10 lg:grid-cols-[21rem_1fr] lg:items-stretch">
          {/* [TELA] COLUNA ESQUERDA: formulário de registro.
              Mesmo padrão das seções da direita: título FORA da caixa, caixa logo abaixo
              (assim a caixa começa na mesma altura das etiquetas de saldo). */}
          <aside aria-labelledby="registrar-titulo" className="flex flex-col gap-3">
            <h2 id="registrar-titulo" className="text-2xl font-bold font-heading">
              Registrar movimentação
            </h2>
            {/* [ESTILO] Caixa do formulário: mesma borda e fundo da tabela do histórico.
                "lg:flex-1" estica a caixa até o fim da tabela do histórico e o "flex flex-col"
                deixa o formulário ocupar a caixa toda (sem vazio branco embaixo): os campos se
                distribuem e o botão fica no fundo. Veja "justify-between" em MovimentacaoForm.tsx.
                Para a caixa voltar ao tamanho do conteúdo, apague "lg:flex-1". */}
            <div className="flex flex-col rounded-md border bg-card p-5 lg:flex-1">
              <MovimentacaoForm
                materiais={materiais}
                materialId={materialId}
                onMaterialChange={setMaterialId}
                onRegistrado={carregar}
              />
            </div>
          </aside>

          {/* [TELA] COLUNA DIREITA: saldo atual + histórico */}
          <main className="flex min-w-0 flex-col gap-10">
            <section aria-labelledby="saldo-titulo" className="flex flex-col gap-3">
              <h2 id="saldo-titulo" className="text-2xl font-bold font-heading">
                Saldo atual
              </h2>
              <SaldoPrateleira
                materiais={materiais}
                selecionadoId={filtroId}
                onSelecionar={selecionar}
                onExcluir={setParaExcluir}
              />
            </section>

            <Historico
              materiais={materiais}
              movimentacoes={movimentacoes}
              filtroId={filtroId}
              onFiltrar={setFiltroId}
            />
          </main>
        </div>
      </div>
      {/* [TELA] Avisos verdes/vermelhos (toast). Posição: bottom-right, top-center... */}
      <Toaster position="bottom-right" richColors />
      <ExcluirMaterialDialog
        material={paraExcluir}
        onFechar={() => setParaExcluir(null)}
        onExcluido={aposExcluir}
      />
    </>
  )
}
