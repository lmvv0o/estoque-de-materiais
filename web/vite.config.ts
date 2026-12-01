// =============================================================================
// vite.config.ts: CONFIGURAÇÃO DO VITE (servidor da tela em http://localhost:5173)
// =============================================================================
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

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
      '/api': 'http://localhost:3000',
      '/docs': 'http://localhost:3000',
      '/openapi.json': 'http://localhost:3000',
    },
  },
})
