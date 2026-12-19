/** Values and shapes of the API (researchers_back, modules/kz-journals). */
export const KZ_FIELDS = [
  'economics',
  'law',
  'education',
  'social',
  'politics',
  'philology',
  'history',
  'philosophy',
  'arts',
  'medicine',
  'biology',
  'ecology',
  'agriculture',
  'food',
  'chemistry',
  'physics',
  'math',
  'it',
  'engineering',
  'earth',
  'tourism',
  'security',
  'multi',
] as const
export type KzField = (typeof KZ_FIELDS)[number]

export const KZ_LISTS = [1, 2, 3, 4] as const
export type KzList = (typeof KZ_LISTS)[number]

export interface LocalText {
  kk: string
  ru: string
}

export interface KzListEntry {
  list: KzList
  field: LocalText
  groups: KzField[]
  /** A month «2026-07» or an issue «2024 №3». */
  since: string
  /** The first month or issue that no longer counts. */
  until?: string
  orders: string[]
  state: 'current' | 'upcoming' | 'ended'
}

export interface KzJournal {
  id: string
  title: string
  siteTitle?: string
  formerTitle?: string
  publisher: LocalText
  issns: string[]
  /** Null when no address could be confirmed. */
  website: string | null
  isPublisherPage: boolean
  /** What the visitor may run into, as of the last check of the addresses. */
  siteIssue?: 'certificate' | 'down'
  entries: KzListEntry[]
}

export interface KzCatalog {
  /** The date of the newest order in the list. */
  listDate: string
  /** When the addresses were last opened. */
  linksCheckedAt: string
  journals: KzJournal[]
}

export interface KzSearchInput {
  title?: string
  abstract: string
  keywords?: string
  field?: KzField
  lists: KzList[]
  language: 'kk' | 'ru'
}

export interface KzMatch {
  journal: KzJournal
  score: number
  /** Only for PRO. */
  reason: string | null
}

export interface KzSearch {
  id: string
  createdAt: string
  input: KzSearchInput
  isPro: boolean
  total: number
  matches: KzMatch[]
}

export interface KzStatus {
  isPro: boolean
  /** Null means no limit. */
  limit: number | null
  remaining: number | null
  aiAvailable: boolean
}
