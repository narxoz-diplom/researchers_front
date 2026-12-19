import { QUARTILES, type MetricRow, type Quartile, type ScopusRow } from './types'

export class DataFileError extends Error {
  readonly code: 'broken' | 'notScopusList' | 'noMetrics'

  constructor(code: DataFileError['code']) {
    super(code)
    this.code = code
  }
}

interface Table {
  name: string
  rows: string[][]
}

/** The «Source title list» from elsevier.com/products/scopus/content. */
export async function readScopusList(file: File): Promise<{ rows: ScopusRow[]; name: string; asOf: string | null }> {
  const { name, rows } = await readXlsxSheet(file)
  const header = rows[0] ?? []
  const column = (pattern: RegExp) => header.findIndex((title) => pattern.test(title.trim()))
  const at = {
    sourceId: column(/^source\s?record id$/i),
    title: column(/^source title/i),
    issn: column(/^issn$/i),
    eissn: column(/^e-?issn$/i),
    active: column(/^active or inactive$/i),
    coverage: column(/^coverage$/i),
    discontinued: column(/discontinued by scopus/i),
  }
  if (Object.values(at).some((index) => index < 0)) throw new DataFileError('notScopusList')

  const list = rows.slice(1).flatMap((row): ScopusRow[] => {
    const sourceId = row[at.sourceId]?.trim() ?? ''
    const title = row[at.title]?.trim() ?? ''
    if (!/^\d{1,20}$/.test(sourceId) || !title) return []
    const isActive = /^active$/i.test(row[at.active]?.trim() ?? '')
    return [
      {
        sourceId,
        title: title.slice(0, 500),
        issn: toIssn(row[at.issn]),
        eissn: toIssn(row[at.eissn]),
        status: row[at.discontinued]?.trim() ? 'DISCONTINUED' : isActive ? 'ACTIVE' : 'INACTIVE',
        coverage: (row[at.coverage] ?? '').trim().slice(0, 300),
      },
    ]
  })
  if (list.length === 0) throw new DataFileError('notScopusList')
  return { rows: list, name, asOf: dateFromName(name) ?? dateFromName(file.name) }
}

/**
 * Quartiles and CiteScore from any table with an ISSN column: the CiteScore export of Scopus
 * Sources, the SCImago CSV, or a list of one's own.
 */
export async function readMetrics(file: File): Promise<MetricRow[]> {
  const isXlsx = /\.xlsx$/i.test(file.name)
  const { rows } = isXlsx ? await readXlsxSheet(file) : { rows: parseCsv(await file.text()) }
  const headerIndex = rows.slice(0, 20).findIndex((row) => row.some((title) => /issn/i.test(title)))
  if (headerIndex < 0) throw new DataFileError('noMetrics')

  const header = rows[headerIndex].map((title) => title.trim())
  const issnColumns = header.flatMap((title, index) => (/issn/i.test(title) ? [index] : []))
  const quartile = header.findIndex((title) => /quartile/i.test(title))
  const percentile = header.findIndex((title) => /percentile/i.test(title))
  const citeScore = header.findIndex((title) => /^cite\s?score(\s?\d{4})?$/i.test(title))
  const sjr = header.findIndex((title) => /^sjr$/i.test(title))
  if (quartile < 0 && percentile < 0 && citeScore < 0 && sjr < 0) throw new DataFileError('noMetrics')

  const found = new Map<string, MetricRow>()
  for (const row of rows.slice(headerIndex + 1)) {
    const metric = {
      quartile: toQuartile(row[quartile], row[percentile]),
      citeScore: toNumber(row[citeScore]),
      sjr: toNumber(row[sjr]),
    }
    if (Object.values(metric).every((value) => value === undefined)) continue
    for (const cell of issnColumns.flatMap((index) => (row[index] ?? '').split(/[,;]/))) {
      const issn = toIssn(cell)
      // Journals with several subject areas take several lines: the best quartile counts.
      const earlier = issn && found.get(issn)
      if (issn && (!earlier || isBetter(metric.quartile, earlier.quartile))) found.set(issn, { issn, ...metric })
    }
  }
  if (found.size === 0) throw new DataFileError('noMetrics')
  return [...found.values()]
}

/** «20349130» or «2034-9130» → «2034-9130». Excel drops leading zeros from numbers. */
export function toIssn(value: string | undefined): string | undefined {
  const digits = (value ?? '').toUpperCase().replace(/[^\dX]/g, '')
  if (digits.length < 4 || digits.length > 8) return undefined
  const full = digits.padStart(8, '0')
  return /^\d{7}[\dX]$/.test(full) && full !== '00000000' ? `${full.slice(0, 4)}-${full.slice(4)}` : undefined
}

function toQuartile(named: string | undefined, percentile: string | undefined): Quartile | undefined {
  const name = named?.trim().toUpperCase()
  const direct = QUARTILES.find((quartile) => quartile === name || quartile === `Q${name}`)
  if (direct) return direct
  const value = toNumber(percentile?.match(/\d+([.,]\d+)?/)?.[0])
  if (value === undefined) return undefined
  return value >= 75 ? 'Q1' : value >= 50 ? 'Q2' : value >= 25 ? 'Q3' : 'Q4'
}

function isBetter(next: Quartile | undefined, current: Quartile | undefined): boolean {
  return next !== undefined && (current === undefined || next < current)
}

function toNumber(value: string | undefined): number | undefined {
  const text = value?.trim().replace(',', '.')
  const number = text ? Number(text) : NaN
  return Number.isFinite(number) && number >= 0 ? number : undefined
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** «Scopus Sources Nov. 2026» → «2026-11-01». */
function dateFromName(name: string): string | null {
  const match = name.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s_-]*(20\d{2})/i)
  if (!match) return null
  const month = MONTHS.indexOf(match[1].toLowerCase()) + 1
  return `${match[2]}-${String(month).padStart(2, '0')}-01`
}

/** The first sheet of a workbook as text. */
async function readXlsxSheet(file: File): Promise<Table> {
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(file).catch(() => {
    throw new DataFileError('broken')
  })
  const read = (path: string) => zip.file(path)?.async('string')
  const [workbook, shared, sheet] = await Promise.all([
    read('xl/workbook.xml'),
    read('xl/sharedStrings.xml'),
    read('xl/worksheets/sheet1.xml'),
  ])
  if (!workbook || !sheet) throw new DataFileError('broken')

  const strings = [...(shared ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(([, item]) => textOf(item))
  const rows = [...sheet.matchAll(/<row[\s>][^>]*>?([\s\S]*?)<\/row>/g)].map(([, row]) => {
    const cells: string[] = []
    for (const [, attributes, content] of row.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const index = columnIndex(attributes.match(/r="([A-Z]+)/)?.[1])
      if (!content || index < 0) continue
      const value = content.match(/<v>([^<]*)<\/v>/)?.[1]
      cells[index] = /t="s"/.test(attributes)
        ? (strings[Number(value)] ?? '')
        : value !== undefined
          ? decode(value)
          : textOf(content)
    }
    return Array.from(cells, (cell) => cell ?? '')
  })
  return { name: decode(workbook.match(/<sheet [^>]*name="([^"]+)"/)?.[1] ?? ''), rows }
}

function textOf(xml: string): string {
  return [...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map(([, text]) => decode(text)).join('')
}

function columnIndex(letters: string | undefined): number {
  return [...(letters ?? '')].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function decode(text: string): string {
  return text.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, code: string) => {
    if (!code.startsWith('#')) return ENTITIES[code] ?? whole
    const isHex = code[1]?.toLowerCase() === 'x'
    return String.fromCodePoint(parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10))
  })
}

export function parseCsv(text: string): string[][] {
  const firstLine = text.slice(0, text.search(/\r?\n|$/))
  const separator = [';', '\t', ','].find((mark) => firstLine.includes(mark)) ?? ','
  const rows: string[][] = [[]]
  let cell = ''
  let isQuoted = false
  const body = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < body.length; i++) {
    const char = body[i]
    if (isQuoted) {
      if (char !== '"') cell += char
      else if (body[i + 1] === '"') {
        cell += '"'
        i++
      } else isQuoted = false
    } else if (char === '"') isQuoted = true
    else if (char === separator || char === '\n') {
      rows[rows.length - 1].push(cell.replace(/\r$/, ''))
      cell = ''
      if (char === '\n') rows.push([])
    } else cell += char
  }
  rows[rows.length - 1].push(cell)
  return rows
}
