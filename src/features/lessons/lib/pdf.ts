import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs')

let loading: Promise<PdfJs> | null = null

/**
 * pdf.js renders pages to <canvas>: no browser PDF toolbar, no download or print button.
 *
 * The legacy build polyfills what the modern one assumes (the modern build
 * touches `Iterator.prototype` at import time and throws «Can't find variable:
 * Iterator» on older Safari). It is loaded on first use, not with the lesson
 * page, so a viewer failure can never take the whole page down.
 */
export function loadPdfjs(): Promise<PdfJs> {
  loading ??= import('pdfjs-dist/legacy/build/pdf.mjs')
    .then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
      return pdfjs
    })
    .catch((error: unknown) => {
      loading = null
      throw error
    })
  return loading
}
