// =============================================================================
// ExcluirMaterialDialog.tsx: JANELA DE CONFIRMAÇÃO "Apagar material"
// Abre ao clicar na lixeira de uma etiqueta. Só apaga depois da confirmação.
// =============================================================================
import { useState } from "react"
import { toast } from "sonner"
import { api, type Material } from "@/api"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface Props {
  material: Material | null // null = janela fechada
  onFechar: () => void
  onExcluido: (id: number) => void
}

export function ExcluirMaterialDialog({ material, onFechar, onExcluido }: Props) {
  const [excluindo, setExcluindo] = useState(false)

  async function excluir() {
    if (!material) return
    setExcluindo(true)
    try {
      // [API] Chama DELETE /api/materiais/:id
      await api.excluirMaterial(material.id)
      toast.success(`Material apagado: ${material.nome}`)
      onExcluido(material.id)
      onFechar()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setExcluindo(false)
    }
  }

  const qtd = material?.movimentacoes ?? 0

  return (
    <AlertDialog open={material !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar “{material?.nome}”?</AlertDialogTitle>
          {/* [TELA] Texto do aviso: avisa se o histórico do material também vai sumir */}
          <AlertDialogDescription>
            {qtd === 0
              ? "O material sai da lista. Isso não pode ser desfeito."
              : `${qtd === 1 ? "A movimentação" : `As ${qtd} movimentações`} dele também ${qtd === 1 ? "será apagada" : "serão apagadas"} do histórico. Isso não pode ser desfeito.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={excluindo}
            className="bg-saida text-white hover:bg-saida/90"
            onClick={(e) => {
              e.preventDefault() // mantém a janela aberta até a API responder
              void excluir()
            }}
          >
            {excluindo ? "Apagando…" : "Apagar material"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
