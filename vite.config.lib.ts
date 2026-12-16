import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { scopeAtlasCss } from './scripts/postcss-scope-atlas-css.mjs'

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [scopeAtlasCss({ rootClass: 'tiptap-atlas-root' })],
    },
  },
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: 'src/lib.ts',
      name: 'TiptapReverseAtlas',
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
      cssFileName: 'style',
    },
    rollupOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
        },
      },
    },
  },
})
