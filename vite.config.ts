import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import manifest from './public/templo/manifesto.json' with { type: 'json' }

// Só os campos necessários ao 2D e à restauração; independentes do fetch do viewer.
const plan = manifest.seats.map(({ id, sector, row, number, area, position, kind }) =>
  ({ id, sector, row, number, area, position, kind }))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __TEMPLE_PLAN__: JSON.stringify(plan) },
  test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', globals: true },
})
