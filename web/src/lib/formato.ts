// =============================================================================
// formato.ts: FUNÇÕES DE FORMATAÇÃO de texto usadas na tela
// =============================================================================

/** "7 caixas", "1 unidade", "3 pares". */
export function comUnidade(n: number, unidade: string): string {
  return `${n} ${plural(n, unidade)}`
}

export function plural(n: number, unidade: string): string {
  if (n === 1 || n === -1) return unidade
  if (/[aeiou]$/i.test(unidade)) return `${unidade}s`
  if (/[rsz]$/i.test(unidade)) return `${unidade}es`
  if (/l$/i.test(unidade)) return `${unidade.slice(0, -1)}is`
  if (/m$/i.test(unidade)) return `${unidade.slice(0, -1)}ns`
  return unidade
}

/** [TELA] Formato da data no histórico: "2026-12-01" → "01/12/2026" */
export function dataBR(iso: string): string {
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

export function hoje(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
