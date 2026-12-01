// =============================================================================
// Historico.tsx: TABELA "HISTÓRICO" + FILTRO POR MATERIAL
// A lista já vem filtrada e ordenada do servidor (listarMovimentacoes em estoque.ts).
// Esta tela só desenha a tabela e avisa quando o filtro muda.
// =============================================================================
import type { Material, Movimentacao } from "@/api"
import { dataBR, plural } from "@/lib/formato"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface Props {
  materiais: Material[]
  movimentacoes: Movimentacao[]
  filtroId: number | null
  onFiltrar: (id: number | null) => void
}

const TODOS = "todos"

export function Historico({ materiais, movimentacoes, filtroId, onFiltrar }: Props) {
  const filtrado = materiais.find((m) => m.id === filtroId)

  return (
    <section aria-labelledby="historico-titulo" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="historico-titulo" className="text-2xl font-bold font-stretch-condensed">
          Histórico
        </h2>
        {/* [TELA] FILTRO POR MATERIAL: "todos" = sem filtro; senão, o id do material.
            Ao mudar, App.tsx busca de novo na API com ?materialId=... */}
        <Select
          value={filtroId === null ? TODOS : String(filtroId)}
          onValueChange={(v) => onFiltrar(v === TODOS ? null : Number(v))}
        >
          <SelectTrigger aria-label="Filtrar por material" className="w-56 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos os materiais</SelectItem>
            {materiais.map((m) => (
              <SelectItem key={m.id} value={String(m.id)}>
                {m.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {movimentacoes.length === 0 ? (
        <p className="rounded-md border border-dashed p-6 text-muted-foreground">
          {filtrado
            ? `Nenhuma movimentação de ${filtrado.nome}. Registre uma entrada para começar.`
            : "Nenhuma movimentação ainda. Registre a primeira entrada no formulário."}
        </p>
      ) : (
        <div className="overflow-hidden rounded-md border bg-card">
          <Table>
            {/* [TELA] COLUNAS DA TABELA. Coluna nova = um <TableHead> aqui
                + um <TableCell> na mesma posição dentro do map logo abaixo. */}
            <TableHeader>
              <TableRow>
                <TableHead className="w-28 pl-4">Data</TableHead>
                <TableHead>Material</TableHead>
                <TableHead className="pr-4 text-right">Movimento</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* [TELA] UMA LINHA POR MOVIMENTAÇÃO: entrada aparece "+10" verde, saída "−3" vermelho */}
              {movimentacoes.map((mv) => {
                const entrada = mv.tipo === "entrada"
                return (
                  <TableRow key={mv.id}>
                    <TableCell className="pl-4 text-muted-foreground">{dataBR(mv.data)}</TableCell>
                    <TableCell className="font-medium">{mv.materialNome}</TableCell>
                    <TableCell className="pr-4 text-right whitespace-nowrap">
                      <span className="sr-only">{entrada ? "Entrada de" : "Saída de"} </span>
                      <span
                        aria-hidden
                        className={cn(
                          "text-lg font-semibold font-stretch-condensed",
                          entrada ? "text-entrada" : "text-saida",
                        )}
                      >
                        {entrada ? "+" : "−"}
                      </span>
                      <span
                        className={cn(
                          "text-lg font-semibold font-stretch-condensed",
                          entrada ? "text-entrada" : "text-saida",
                        )}
                      >
                        {mv.quantidade}
                      </span>{" "}
                      <span className="text-sm text-muted-foreground">
                        {plural(mv.quantidade, mv.unidade)}
                      </span>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  )
}
