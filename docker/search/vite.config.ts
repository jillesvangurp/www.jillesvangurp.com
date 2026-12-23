import { defineConfig } from 'vite'

export default defineConfig({
  base: '/search/',
  build: {
    outDir: '/root/public/search',
    emptyOutDir: true,
    rolldownOptions: {
      input: 'main.ts',
      output: { entryFileNames: 'main.js', assetFileNames: '[name][extname]' }
    }
  }
})
