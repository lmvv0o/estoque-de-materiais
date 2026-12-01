import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react"
import { api, type Material, type TipoMovimentacao } from "@/api"
import { comUnidade, hoje } from "@/lib/formato"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

interface Props {
  materiais: Material[]
  materialId: number | null
  onMaterialChange: (id: number) => void
  onRegistrado: () => void
}

export function MovimentacaoForm({ materiais, materialId, onMaterialChange, onRegistrado }: Props) {
  const [tipo, setTipo] = useState<TipoMovimentacao>("entrada")
  const [quantidade, setQuantidade] = useState("")
  const [data, setData] = useState(hoje)
  const [enviando, setEnviando] = useState(false)

  const material = materiais.find((m) => m.id === materialId) ?? null
  const qtd = Number(quantidade)
  const qtdValida = quantidade !== "" && Number.isInteger(qtd) && qtd > 0
  const faltaSaldo = tipo === "saida" && material !== null && qtdValida && qtd > material.saldo
  const acao = tipo === "entrada" ? "Registrar entrada" : "Registrar saída"

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!material) return
    setEnviando(true)
    try {
      await api.registrarMovimentacao({ materialId: material.id, tipo, quantidade: qtd, data })
      toast.success(
        `${tipo === "entrada" ? "Entrada registrada" : "Saída registrada"}: ${comUnidade(qtd, material.unidade)} de ${material.nome}`,
      )
      setQuantidade("")
      onRegistrado()
    } catch (erro) {
      toast.error((erro as Error).message)
      onRegistrado() // recarrega: o saldo pode ter mudado por outra pessoa
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <div className="grid gap-2">
        <Label htmlFor="material">Material</Label>
        <Select
          value={materialId === null ? "" : String(materialId)}
          onValueChange={(v) => onMaterialChange(Number(v))}
        >
          <SelectTrigger id="material" className="w-full bg-card">
            <SelectValue placeholder="Escolha o material" />
          </SelectTrigger>
          <SelectContent>
            {materiais.map((m) => (
              <SelectItem key={m.id} value={String(m.id)}>
                {m.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label id="tipo-label">Movimento</Label>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          value={tipo}
          onValueChange={(v) => v && setTipo(v as TipoMovimentacao)}
          aria-labelledby="tipo-label"
          className="w-full"
        >
          <ToggleGroupItem
            value="entrada"
            className="flex-1 bg-card data-[state=on]:border-entrada data-[state=on]:bg-entrada data-[state=on]:text-white"
          >
            <ArrowDownToLine /> Entrada
          </ToggleGroupItem>
          <ToggleGroupItem
            value="saida"
            className="flex-1 bg-card data-[state=on]:border-saida data-[state=on]:bg-saida data-[state=on]:text-white"
          >
            <ArrowUpFromLine /> Saída
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="grid gap-2">
          <Label htmlFor="quantidade">Quantidade</Label>
          <Input
            id="quantidade"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            required
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            aria-invalid={faltaSaldo || undefined}
            aria-describedby="quantidade-ajuda"
            className="bg-card text-lg"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="data">Data</Label>
          <Input
            id="data"
            type="date"
            required
            max={hoje()}
            value={data}
            onChange={(e) => setData(e.target.value)}
            className="bg-card"
          />
        </div>
        <p
          id="quantidade-ajuda"
          className={`col-span-2 -mt-1 text-sm ${faltaSaldo ? "text-saida" : "text-muted-foreground"}`}
        >
          {material === null
            ? "Escolha um material para ver o saldo."
            : faltaSaldo
              ? `Só há ${comUnidade(material.saldo, material.unidade)} em estoque.`
              : `Em estoque: ${comUnidade(material.saldo, material.unidade)}.`}
        </p>
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={!material || !qtdValida || enviando}
        className={tipo === "entrada" ? "bg-entrada hover:bg-entrada/90" : "bg-saida hover:bg-saida/90"}
      >
        {enviando ? "Registrando…" : acao}
      </Button>
    </form>
  )
}
