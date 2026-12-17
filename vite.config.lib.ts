import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { scopeKlxqCss } from './scripts/postcss-scope-klxq-css.mjs'

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [scopeKlxqCss({ rootClass: 'klxq-editor-root' })],
    },
  },
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: 'src/lib.ts',
      name: 'KlxqEditor',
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
