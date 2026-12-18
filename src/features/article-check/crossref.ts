import type { Reference } from './types'

/** Worst first: the order the results are shown in. */
export const REFERENCE_STATUSES = [
  'retracted',
  'notFound',
  'mismatch',
  'unmatched',
  'failed',
  'elsewhere',
  'ok',
] as const
export type ReferenceStatus = (typeof REFERENCE_STATUSES)[number]

export interface ReferenceCheck {
  reference: Reference
  status: ReferenceStatus
  /** Title the registry has for this DOI, or for the entry it found. */
  foundTitle?: string
  /** DOI of an entry that came without one. */
  foundDoi?: string
}

interface CrossrefWork {
  DOI: string
  title?: string[]
  issued?: { 'date-parts'?: (number | null)[][] }
  'updated-by'?: { type?: string }[]
}

/** Crossref lets anonymous visitors make 5 look-ups or 1 search a second, one at a time. */
const LOOKUP_PAUSE_MS = 220
const SEARCH_PAUSE_MS = 1100
const REQUEST_TIMEOUT_MS = 20_000

/** Looks every entry up in Crossref. Only the entries themselves leave the browser. */
export async function checkReferenceList(
  references: Reference[],
  onProgress: (checks: ReferenceCheck[]) => void,
  signal: AbortSignal,
): Promise<void> {
  const checks: ReferenceCheck[] = []
  for (const reference of references) {
    signal.throwIfAborted()
    try {
      checks.push(reference.doi ? await checkDoi(reference, reference.doi, signal) : await search(reference, signal))
    } catch (error) {
      if (signal.aborted) throw error
      checks.push({ reference, status: 'failed' })
    }
    onProgress([...checks])
    await pause(reference.doi ? LOOKUP_PAUSE_MS : SEARCH_PAUSE_MS, signal)
  }
}

async function checkDoi(reference: Reference, doi: string, signal: AbortSignal): Promise<ReferenceCheck> {
  const response = await request(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, signal)
  if (response.status === 404) {
    // Some publishers register DOIs with other agencies; doi.org knows them all.
    const handle = await request(`https://doi.org/api/handles/${encodeURIComponent(doi)}`, signal)
    return { reference, status: handle.ok ? 'elsewhere' : handle.status === 404 ? 'notFound' : 'failed' }
  }
  if (!response.ok) return { reference, status: 'failed' }

  const { message } = (await response.json()) as { message: CrossrefWork }
  const foundTitle = cleanTitle(message.title?.[0])
  if (isRetracted(message)) return { reference, status: 'retracted', foundTitle }
  const isOther = foundTitle !== undefined && titleOverlap(foundTitle, reference.raw).share < 0.6
  return { reference, status: isOther ? 'mismatch' : 'ok', foundTitle }
}

async function search(reference: Reference, signal: AbortSignal): Promise<ReferenceCheck> {
  const query = new URLSearchParams({ 'query.bibliographic': reference.raw.slice(0, 400), rows: '1' })
  const response = await request(`https://api.crossref.org/works?${query}`, signal)
  if (!response.ok) return { reference, status: 'failed' }

  const { message } = (await response.json()) as { message: { items: CrossrefWork[] } }
  const work = message.items[0]
  const foundTitle = cleanTitle(work?.title?.[0])
  if (!work || !foundTitle) return { reference, status: 'unmatched' }

  const { words, share } = titleOverlap(foundTitle, reference.raw)
  const year = work.issued?.['date-parts']?.[0]?.[0]
  // A short title fits too many entries, so the words and the year both have to agree.
  const sameYear = !year || !reference.year || Math.abs(year - reference.year) <= 1
  if (words < 3 || share < 0.8 || !sameYear) return { reference, status: 'unmatched' }
  return { reference, status: isRetracted(work) ? 'retracted' : 'ok', foundTitle, foundDoi: work.DOI }
}

function isRetracted(work: CrossrefWork): boolean {
  return (
    /^(retracted|withdrawn)\b/i.test(work.title?.[0] ?? '') ||
    (work['updated-by'] ?? []).some((update) => update.type === 'retraction' || update.type === 'withdrawal')
  )
}

function cleanTitle(title?: string): string | undefined {
  const clean = title
    ?.replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean || undefined
}

function splitWords(text: string): string[] {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
}

/** How much of the registered title the entry repeats, by its longer words. */
export function titleOverlap(title: string, entry: string): { words: number; share: number } {
  const titleWords = splitWords(title.replace(/^(retracted|withdrawn)( article)?:?/i, ''))
  const words = [...new Set(titleWords)].filter((word) => word.length > 3)
  const entryWords = splitWords(entry)
  const known = new Set(entryWords)
  // Words cut in two by a line end in a PDF still count.
  const solid = entryWords.join('')
  const matched = words.filter((word) => known.has(word) || (word.length > 6 && solid.includes(word)))
  return { words: words.length, share: words.length ? matched.length / words.length : 1 }
}

async function request(url: string, signal: AbortSignal): Promise<Response> {
  const response = await load(url, signal)
  if (response.status !== 429 && response.status < 500) return response
  await pause(3000, signal)
  return load(url, signal)
}

async function load(url: string, signal: AbortSignal): Promise<Response> {
  // AbortSignal.any() would do this, but Safari 16 does not have it.
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timer = setTimeout(abort, REQUEST_TIMEOUT_MS)
  signal.addEventListener('abort', abort)
  try {
    return await fetch(url, { signal: controller.signal, referrerPolicy: 'no-referrer' })
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, ms)
    signal.addEventListener('abort', abort, { once: true })
  })
}
