// =============================================================================
// SaldoPrateleira.tsx: "SALDO ATUAL" (as etiquetas com o número grande)
// Mostra uma etiqueta por material. O saldo já vem calculado do servidor.
// Clicar numa etiqueta escolhe o material no formulário e filtra o histórico.
// =============================================================================
import { Trash2 } from "lucide-react"
import type { Material } from "@/api"
import { plural } from "@/lib/formato"
import { cn } from "@/lib/utils"

interface Props {
  materiais: Material[]
  selecionadoId: number | null
  onSelecionar: (id: number) => void
  onExcluir: (material: Material) => void // abre a confirmação de apagar
}

/** Saldo atual de cada material, como etiquetas de prateleira. */
export function SaldoPrateleira({ materiais, selecionadoId, onSelecionar, onExcluir }: Props) {
  if (materiais.length === 0) {
    return (
      <p className="rounded-md border border-dashed p-6 text-muted-foreground">
        Nenhum material cadastrado. Use “Novo material” para começar.
      </p>
    )
  }

  return (
    // [ESTILO] Grade de etiquetas: cada uma tem no mínimo 9.5rem de largura.
    // Aumente o número para etiquetas maiores (e menos por linha).
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
      {materiais.map((m) => {
        const selecionado = m.id === selecionadoId
        // [REGRA] (lado da tela) quando a etiqueta fica "Sem estoque" (faixa vermelha).
        //   Para avisar estoque baixo, troque por algo como: m.saldo <= 2
        const vazio = m.saldo === 0
        return (
          <li key={m.id} className="relative">
            <button
              type="button"
              onClick={() => onSelecionar(m.id)}
              aria-pressed={selecionado}
              className={cn(
                "group relative flex h-full w-full flex-col items-start gap-1 overflow-hidden rounded-md border bg-card px-4 pt-3 pb-3 pl-5 text-left transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                "hover:border-primary/60",
                selecionado && "border-primary ring-1 ring-primary",
              )}
            >
              {/* faixa lateral: verde com estoque, ferrugem quando zerado */}
              <span
                aria-hidden
                className={cn(
                  "absolute inset-y-0 left-0 w-1.5",
                  vazio ? "bg-saida/70" : "bg-entrada/70",
                  selecionado && "bg-primary",
                )}
              />
              <span className="line-clamp-2 pr-6 font-medium leading-snug">{m.nome}</span>
              <span className="mt-auto flex items-baseline gap-1.5">
                {/* [TELA] O NÚMERO DO SALDO (text-5xl = tamanho da fonte) */}
                <span
                  className={cn(
                    "text-5xl leading-none font-bold tracking-tight font-heading",
                    vazio ? "text-muted-foreground" : "text-foreground",
                  )}
                >
                  {m.saldo}
                </span>
                <span className="text-sm text-muted-foreground">{plural(m.saldo, m.unidade)}</span>
              </span>
              {vazio && <span className="text-xs font-medium text-saida">Sem estoque</span>}
            </button>
            {/* [TELA] LIXEIRA: abre a confirmação de apagar (ExcluirMaterialDialog.tsx).
                Fica fora do botão da etiqueta porque HTML não aceita botão dentro de botão. */}
            <button
              type="button"
              onClick={() => onExcluir(m)}
              aria-label={`Apagar ${m.nome}`}
              title="Apagar material"
              className="absolute top-2 right-2 grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-saida/10 hover:text-saida focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
