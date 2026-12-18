import type { ExtractedText } from './types'

export const ARTICLE_FILE_ACCEPT = '.docx,.pdf,.txt'
export const ARTICLE_MAX_FILE_MB = 30

export type ExtractErrorCode = 'unsupported' | 'oldDoc' | 'tooLarge' | 'noText' | 'broken'

export class ExtractError extends Error {
  code: ExtractErrorCode

  constructor(code: ExtractErrorCode) {
    super(code)
    this.code = code
  }
}

/** Reads the text of a manuscript in the browser; the file itself is not sent anywhere. */
export async function extractArticleText(file: File): Promise<ExtractedText> {
  if (file.size > ARTICLE_MAX_FILE_MB * 1024 * 1024) throw new ExtractError('tooLarge')
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (extension === 'doc') throw new ExtractError('oldDoc')

  let extracted: ExtractedText
  try {
    if (extension === 'docx') extracted = await extractDocx(await file.arrayBuffer())
    else if (extension === 'pdf') extracted = await extractPdf(await file.arrayBuffer())
    else if (extension === 'txt') extracted = { text: await file.text() }
    else throw new ExtractError('unsupported')
  } catch (error) {
    throw error instanceof ExtractError ? error : new ExtractError('broken')
  }
  // A scanned PDF opens fine but holds pictures, not letters.
  if (extracted.text.replace(/\s/g, '').length < 200) throw new ExtractError('noText')
  return extracted
}

const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const MATH_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/math'

async function extractDocx(data: ArrayBuffer): Promise<ExtractedText> {
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(data)
  const xml = await zip.file('word/document.xml')?.async('string')
  if (!xml) throw new ExtractError('broken')

  const document = new DOMParser().parseFromString(xml, 'application/xml')
  const body = document.getElementsByTagNameNS(WORD_NS, 'body')[0]
  if (!body) throw new ExtractError('broken')

  const lines: string[] = []
  let title: string | undefined
  const walk = (parent: Element) => {
    for (const node of Array.from(parent.children)) {
      if (node.namespaceURI !== WORD_NS) continue
      if (node.localName === 'p') {
        const text = paragraphText(node)
        const style = node.getElementsByTagNameNS(WORD_NS, 'pStyle')[0]?.getAttributeNS(WORD_NS, 'val')
        if (!title && style === 'Title' && text.trim()) title = text.trim()
        lines.push(...text.split('\n'))
      } else if (node.localName === 'tbl') {
        // One line a row: a cell reading «Results» must not look like a heading.
        for (const row of Array.from(node.getElementsByTagNameNS(WORD_NS, 'tr'))) {
          const cells = Array.from(row.children).filter((cell) => cell.localName === 'tc')
          lines.push(cells.map((cell) => paragraphText(cell).replace(/\s+/g, ' ').trim()).join(' | '))
        }
      } else if (node.localName === 'sdt' || node.localName === 'sdtContent' || node.localName === 'ins') {
        walk(node)
      }
    }
  }
  walk(body)

  const hasReviewMarks =
    document.getElementsByTagNameNS(WORD_NS, 'ins').length > 0 ||
    document.getElementsByTagNameNS(WORD_NS, 'del').length > 0 ||
    document.getElementsByTagNameNS(WORD_NS, 'commentReference').length > 0

  return { text: lines.join('\n'), title, hasReviewMarks }
}

function paragraphText(node: Element): string {
  let text = ''
  for (const child of Array.from(node.children)) {
    // Word keeps a second copy of shapes here for old versions.
    if (child.localName === 'Fallback') continue
    const isWord = child.namespaceURI === WORD_NS
    if ((isWord || child.namespaceURI === MATH_NS) && child.localName === 't') text += child.textContent ?? ''
    else if (isWord && child.localName === 'tab') text += child.parentElement?.localName === 'tabs' ? '' : '\t'
    else if (isWord && (child.localName === 'br' || child.localName === 'cr')) text += '\n'
    else if (isWord && child.localName === 'noBreakHyphen') text += '-'
    else if (isWord && child.localName === 'p') text += `${paragraphText(child)}\n`
    else text += paragraphText(child)
  }
  return text
}

async function extractPdf(data: ArrayBuffer): Promise<ExtractedText> {
  const { loadPdfjs } = await import('@/features/lessons/lib/pdf')
  const pdfjs = await loadPdfjs()
  const task = pdfjs.getDocument({ data })
  const pdf = await task.promise
  try {
    const pages: string[][] = []
    let title: string | undefined
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number)
      const { items } = await page.getTextContent()
      const lines: PrintedLine[] = [{ text: '', size: 0, longest: 0 }]
      for (const item of items) {
        if (!('str' in item)) continue
        const line = lines[lines.length - 1]
        line.text += item.str
        // The size of the longest piece: a lone symbol may be printed bigger.
        if (item.str.trim().length > line.longest) {
          line.longest = item.str.trim().length
          line.size = item.height
        }
        if (item.hasEOL) lines.push({ text: '', size: 0, longest: 0 })
      }
      if (number === 1) title = largestText(lines)
      pages.push(lines.map((line) => line.text.trim()).filter(Boolean))
      page.cleanup()
    }
    return { text: dropRunningHeads(pages).join('\n'), title }
  } finally {
    await task.destroy()
  }
}

interface PrintedLine {
  text: string
  size: number
  longest: number
}

/** Codes, the journal's name and authors («А. БЕРДІҚҰЛОВА1✉») print as big as the title. */
const NOT_TITLE =
  /удк|әож|мрнти|мғтар|ғтамр|\budc\b|irsti|issn|doi|@|https?:|✉|\p{Lu}\.\s?(\p{Lu}\p{L}?\.\s?)?\p{Lu}\p{L}{2,}|^(research|original|review) article$|open access|хабаршысы|вестник|journal|bulletin/iu

const ABSTRACT_START = /^\s*(abstract|аннотация|аңдатпа)/i

/** The title is the biggest print on the first page, on one to four lines in a row. */
function largestText(lines: PrintedLine[]): string | undefined {
  const printed = lines.filter((line) => line.text.trim())
  const fits = ({ text }: PrintedLine) => text.trim().split(/\s+/).length >= 2 && !NOT_TITLE.test(text)
  const size = Math.max(0, ...printed.filter(fits).map((line) => line.size))
  const first = printed.findIndex((line) => fits(line) && line.size > size - 0.5)
  const title: string[] = []
  for (const line of printed.slice(Math.max(0, first), first + 4)) {
    if (line.size <= size - 0.5 || NOT_TITLE.test(line.text) || ABSTRACT_START.test(line.text)) break
    title.push(line.text.trim())
  }
  return title.join(' ') || undefined
}

/** Page numbers and headers repeated on every page would end up inside sentences and references. */
function dropRunningHeads(pages: string[][]): string[] {
  const key = (line: string) => line.replace(/\d+/g, '#').toLowerCase()
  const seen = new Map<string, number>()
  for (const page of pages) {
    const edges = new Set([...page.slice(0, 3), ...page.slice(-3)].map(key))
    for (const line of edges) seen.set(line, (seen.get(line) ?? 0) + 1)
  }
  const limit = Math.max(3, Math.ceil(pages.length / 3))
  return pages.flatMap((page) =>
    page.filter((line, index) => {
      const onEdge = index < 3 || index >= page.length - 3
      return !(onEdge && (/^\d{1,4}$/.test(line) || (seen.get(key(line)) ?? 0) >= limit))
    }),
  )
}
