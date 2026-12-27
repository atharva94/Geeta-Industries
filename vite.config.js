import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), viteStaticCopy({
    targets: [
      { src: 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', dest: 'ocr', rename: { stripBase: true } },
      { src: 'node_modules/pdfjs-dist/wasm/*', dest: 'pdf-wasm', rename: { stripBase: true } },
      { src: 'node_modules/pdfjs-dist/standard_fonts/*', dest: 'pdf-fonts', rename: { stripBase: true } },
      { src: 'node_modules/pdfjs-dist/cmaps/*', dest: 'pdf-cmaps', rename: { stripBase: true } }
    ]
  })],
})
