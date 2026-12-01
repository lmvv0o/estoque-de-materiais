// =============================================================================
// MovimentacaoForm.tsx: FORMULÁRIO "Registrar movimentação" (coluna esquerda)
// Campos: material, entrada/saída, quantidade, data + botão de registrar.
// A validação daqui é só para ajudar o usuário; quem decide de verdade é o
// servidor (server/src/estoque.ts).
// =============================================================================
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
  // [TELA] Valores iniciais do formulário: começa em "entrada", quantidade vazia, data de hoje.
  const [tipo, setTipo] = useState<TipoMovimentacao>("entrada")
  const [quantidade, setQuantidade] = useState("")
  const [data, setData] = useState(hoje)
  const [enviando, setEnviando] = useState(false)

  const material = materiais.find((m) => m.id === materialId) ?? null
  const qtd = Number(quantidade)
  // [REGRA] (lado da tela) quantidade inteira e > 0. Se for inválida, o botão fica desligado.
  //   Mesma regra do servidor: se mudar lá (estoque.ts), mude aqui também.
  const qtdValida = quantidade !== "" && Number.isInteger(qtd) && qtd > 0
  // [REGRA] (lado da tela) aviso "Só há X em estoque" quando a saída passa do saldo.
  //   O botão NÃO é bloqueado: o pedido vai ao servidor, que recusa (teste do enunciado).
  const faltaSaldo = tipo === "saida" && material !== null && qtdValida && qtd > material.saldo
  const acao = tipo === "entrada" ? "Registrar entrada" : "Registrar saída"

  // [TELA] O QUE ACONTECE AO CLICAR EM "Registrar": envia para a API e mostra o aviso.
  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!material) return
    setEnviando(true)
    try {
      // Envia para POST /api/movimentacoes. Campo novo no formulário? Inclua neste objeto.
      await api.registrarMovimentacao({ materialId: material.id, tipo, quantidade: qtd, data })
      // [TELA] Texto do aviso verde de sucesso.
      toast.success(
        `${tipo === "entrada" ? "Entrada registrada" : "Saída registrada"}: ${comUnidade(qtd, material.unidade)} de ${material.nome}`,
      )
      setQuantidade("")
      onRegistrado()
    } catch (erro) {
      // [TELA] Aviso vermelho: mostra a mensagem de erro que veio do servidor.
      toast.error((erro as Error).message)
      onRegistrado() // recarrega: o saldo pode ter mudado por outra pessoa
    } finally {
      setEnviando(false)
    }
  }

  return (
    // [ESTILO] "flex-1 justify-between": o formulário ocupa a caixa inteira (que pode ser mais
    // alta que o conteúdo) e distribui os campos, com o botão no fundo, sem vazio branco.
    // "gap-5" é o espaço mínimo entre os campos.
    <form onSubmit={enviar} className="flex flex-1 flex-col justify-between gap-5">
      {/* [TELA] CAMPO MATERIAL (lista de seleção) */}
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

      {/* [TELA] BOTÕES ENTRADA / SAÍDA (verde = entrada, vermelho = saída) */}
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

      {/* [TELA] CAMPOS QUANTIDADE E DATA. Para um campo novo (ex.: observação),
          copie um desses blocos <div>, crie um useState lá em cima e envie em enviar(). */}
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
            max={hoje()} // [REGRA] (lado da tela) não deixa escolher data futura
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

      {/* [TELA] BOTÃO REGISTRAR: desligado sem material ou com quantidade inválida */}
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
