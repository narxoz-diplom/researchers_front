/**
 * pdf.js 6 (even its legacy build) assumes Safari 17.4+. Safari 16.x lacks
 * Promise.withResolvers and ArrayBuffer#transferToFixedLength, which made every
 * PDF fail to open there. Installed in the page and, via its source text, in
 * the pdf.js worker. Self-contained on purpose: the function is serialized with
 * toString(), so it must not reference anything outside its own body.
 */
export function installPdfPolyfills(): void {
  const P = Promise as unknown as Record<string, unknown>
  if (typeof P.withResolvers !== 'function') {
    Object.defineProperty(Promise, 'withResolvers', {
      configurable: true,
      writable: true,
      value: function withResolvers() {
        let resolve: unknown
        let reject: unknown
        const promise = new Promise((res, rej) => {
          resolve = res
          reject = rej
        })
        return { promise, resolve, reject }
      },
    })
  }
  const proto = ArrayBuffer.prototype as unknown as Record<string, unknown>
  for (const name of ['transferToFixedLength', 'transfer']) {
    if (typeof proto[name] !== 'function') {
      Object.defineProperty(ArrayBuffer.prototype, name, {
        configurable: true,
        writable: true,
        // Copies instead of detaching the source buffer; pdf.js only needs the result.
        value: function transfer(this: ArrayBuffer, newLength?: number) {
          const length = newLength === undefined ? this.byteLength : Math.max(0, Math.floor(newLength))
          const copy = new ArrayBuffer(length)
          new Uint8Array(copy).set(new Uint8Array(this, 0, Math.min(length, this.byteLength)))
          return copy
        },
      })
    }
  }
}
