// =============================================================================
// vite.config.ts: CONFIGURAÇÃO DO VITE (servidor da tela em http://localhost:5173)
// =============================================================================
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// [CONFIG] Endereço da API (padrão: porta 3000). Dá para trocar com a variável API_URL.
const API = process.env.API_URL ?? 'http://localhost:3000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Permite escrever import "@/components/..." em vez de "../../components/..."
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // [CONFIG] PROXY: quando a tela pede /api/..., o Vite repassa para a API na porta 3000.
    // É assim que o front (5173) conversa com o back (3000). Mudou a porta da API? Mude aqui.
    proxy: {
      '/api': API,
      '/docs': API,
      '/openapi.json': API,
    },
  },
})
