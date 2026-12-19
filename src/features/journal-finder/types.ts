/** Values and shapes of the API (researchers_back, modules/journal-finder). */
export const RESEARCH_FIELDS = [
  'economics',
  'business',
  'social',
  'engineering',
  'environmental',
  'education',
  'computer',
  'medicine',
  'multidisciplinary',
  'other',
] as const
export type ResearchField = (typeof RESEARCH_FIELDS)[number]

export const QUARTILES = ['Q1', 'Q2', 'Q3', 'Q4'] as const
export type Quartile = (typeof QUARTILES)[number]

export const PUBLICATION_TYPES = ['both', 'open', 'subscription'] as const
export type PublicationType = (typeof PUBLICATION_TYPES)[number]

export const APC_OPTIONS = ['any', 'free', 'paid'] as const
export type ApcOption = (typeof APC_OPTIONS)[number]

export const ORIGINS = ['any', 'international', 'kz'] as const
export type JournalOrigin = (typeof ORIGINS)[number]

export type ScopusState = 'verified' | 'inactive' | 'discontinued' | 'not_found' | 'verification_required'

export interface SearchInput {
  title?: string
  abstract: string
  keywords?: string
  field: ResearchField
  quartiles: Quartile[]
  publicationType: PublicationType
  apc: ApcOption
  maxWeeks?: number
  origin: JournalOrigin
  language: 'kk' | 'ru'
}

export interface JournalDetails {
  citeScore: number | null
  sjr: number | null
  hIndex: number | null
  worksPerYear: number | null
  hasApc: boolean | null
  apcPrice: number | null
  apcCurrency: string | null
  apcUrl: string | null
  weeksToPublish: number | null
  instructionsUrl: string | null
  reason: string | null
  similarWorks: { title: string; year: number | null; url: string }[]
}

export interface JournalMatch {
  id: string
  title: string
  issns: string[]
  publisher: string | null
  website: string | null
  country: string | null
  isOpenAccess: boolean
  isInDoaj: boolean
  isSuspectedHijacked: boolean
  subjects: string[]
  topics: string[]
  aimsUrl: string | null
  fetchedAt: string
  /** Null in favourites: they are not tied to one article. */
  score: number | null
  scopus: { state: ScopusState; sourceId: string | null; coverage: string | null; asOf: string | null }
  quartile: Quartile | null
  metricsSource: string | null
  metricsAsOf: string | null
  locked: boolean
  details: JournalDetails | null
}

export interface JournalAdvice {
  bestFit: { journalId: string; title: string; text: string }[]
  q1Outlook: string
  adaptation: { journalId: string; title: string; text: string }[]
  keywords: { current: string; suggested: string; why: string }[]
}

export interface JournalSearch {
  id: string
  createdAt: string
  input: SearchInput
  query: string
  keywords: string[]
  aiUsed: boolean
  scopusChecked: boolean
  total: number
  isPro: boolean
  matches: JournalMatch[]
  warnings: JournalMatch[]
  advice: JournalAdvice | null
}

export interface JournalSearchSummary {
  id: string
  createdAt: string
  title: string
}

export interface FinderStatus {
  isPro: boolean
  /** Null means no limit. */
  limit: number | null
  remaining: number | null
  aiAvailable: boolean
  metrics: { label: string; asOf: string } | null
}

/* Admin: journal data files */

export type JournalDataKind = 'SCOPUS' | 'METRICS'

export interface LoadedData {
  label: string
  asOf: string
  activatedAt: string | null
  rowCount: number
  isExpired: boolean
}

export interface JournalDataStatus {
  scopus: LoadedData | null
  metrics: LoadedData | null
  openAlex: { hasApiKey: boolean; keyHint?: string }
  hasGeminiKey: boolean
}

export interface ScopusRow {
  sourceId: string
  title: string
  issn?: string
  eissn?: string
  status: 'ACTIVE' | 'INACTIVE' | 'DISCONTINUED'
  coverage: string
}

export interface MetricRow {
  issn: string
  quartile?: Quartile
  citeScore?: number
  sjr?: number
}
