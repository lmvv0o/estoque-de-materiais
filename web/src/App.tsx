import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { api, type Material, type Movimentacao } from "@/api"
import { Historico } from "@/components/Historico"
import { MovimentacaoForm } from "@/components/MovimentacaoForm"
import { NovoMaterialDialog } from "@/components/NovoMaterialDialog"
import { SaldoPrateleira } from "@/components/SaldoPrateleira"
import { Toaster } from "@/components/ui/sonner"

export default function App() {
  const [materiais, setMateriais] = useState<Material[]>([])
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([])
  const [materialId, setMaterialId] = useState<number | null>(null) // material do formulário
  const [filtroId, setFiltroId] = useState<number | null>(null) // filtro do histórico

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

  return (
    <>
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-foreground/15 pb-6">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight font-stretch-condensed sm:text-5xl">
              Estoque do laboratório
            </h1>
            <p className="mt-1 text-muted-foreground">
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

        <div className="grid items-start gap-10 lg:grid-cols-[21rem_1fr]">
          <aside
            aria-labelledby="registrar-titulo"
            className="rounded-lg border border-foreground/15 bg-secondary/60 p-5 lg:sticky lg:top-6"
          >
            <h2 id="registrar-titulo" className="mb-5 text-2xl font-bold font-stretch-condensed">
              Registrar movimentação
            </h2>
            <MovimentacaoForm
              materiais={materiais}
              materialId={materialId}
              onMaterialChange={setMaterialId}
              onRegistrado={carregar}
            />
          </aside>

          <main className="flex min-w-0 flex-col gap-10">
            <section aria-labelledby="saldo-titulo" className="flex flex-col gap-3">
              <h2 id="saldo-titulo" className="text-2xl font-bold font-stretch-condensed">
                Saldo atual
              </h2>
              <SaldoPrateleira
                materiais={materiais}
                selecionadoId={filtroId}
                onSelecionar={selecionar}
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
      <Toaster position="bottom-right" richColors />
    </>
  )
}
