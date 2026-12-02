import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { installPdfPolyfills } from './pdf-polyfills'

type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs')

let loading: Promise<PdfJs> | null = null

/**
 * A tiny module worker: the polyfills, then the untouched pdf.js worker file.
 * pdf.js creates it from workerSrc and waits for its «ready» message, so the
 * asynchronous import inside is safe. The worker file itself is never re-bundled.
 */
function polyfilledWorkerSrc(): string {
  const absolute = new URL(workerUrl, window.location.href).href
  const source = `(${installPdfPolyfills.toString()})();\nimport(${JSON.stringify(absolute)});\n`
  return URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
}

/**
 * pdf.js renders pages to <canvas>: no browser PDF toolbar, no download or print button.
 *
 * The legacy build plus our polyfills keeps it working on Safari 16 (the modern
 * build throws «Can't find variable: Iterator» there). Loaded on first use, not
 * with the lesson page, so a viewer failure can never take the whole page down.
 */
export function loadPdfjs(): Promise<PdfJs> {
  installPdfPolyfills()
  loading ??= import('pdfjs-dist/legacy/build/pdf.mjs')
    .then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = polyfilledWorkerSrc()
      return pdfjs
    })
    .catch((error: unknown) => {
      loading = null
      throw error
    })
  return loading
}
