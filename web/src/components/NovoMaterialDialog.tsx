// =============================================================================
// NovoMaterialDialog.tsx: JANELINHA "Novo material" (botão no cabeçalho)
// Cadastra um material com nome e unidade. Ele nasce com saldo 0.
// =============================================================================
import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { Plus } from "lucide-react"
import { api, type Material } from "@/api"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// [TELA] Sugestões que aparecem no campo "Unidade de medida" (o usuário pode digitar outra).
const UNIDADES_COMUNS = ["unidade", "caixa", "pacote", "rolo", "metro", "par"]

export function NovoMaterialDialog({ onCriado }: { onCriado: (m: Material) => void }) {
  const [aberto, setAberto] = useState(false)
  const [nome, setNome] = useState("")
  const [unidade, setUnidade] = useState("unidade")
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function mudarAberto(v: boolean) {
    setAberto(v)
    if (!v) {
      setNome("")
      setUnidade("unidade")
      setErro(null)
    }
  }

  // [TELA] Ao clicar em "Cadastrar material": envia para POST /api/materiais.
  // Erro (ex.: nome repetido) aparece em vermelho dentro da própria janelinha.
  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setErro(null)
    try {
      const material = await api.criarMaterial({ nome, unidade })
      toast.success(`Material cadastrado: ${material.nome}`)
      onCriado(material)
      mudarAberto(false)
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={mudarAberto}>
      <DialogTrigger asChild>
        <Button variant="outline" className="bg-card">
          <Plus /> Novo material
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={enviar} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Cadastrar material</DialogTitle>
            <DialogDescription>Ele começa com saldo zero.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="nome">Nome</Label>
            <Input
              id="nome"
              required
              autoFocus
              placeholder="Ex.: Fita isolante"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="unidade">Unidade de medida</Label>
            <Input
              id="unidade"
              required
              list="unidades-comuns"
              value={unidade}
              onChange={(e) => setUnidade(e.target.value)}
            />
            <datalist id="unidades-comuns">
              {UNIDADES_COMUNS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </div>

          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={enviando}>
              {enviando ? "Cadastrando…" : "Cadastrar material"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
