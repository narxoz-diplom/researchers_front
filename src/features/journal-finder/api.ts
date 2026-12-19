import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type {
  FinderStatus,
  JournalAdvice,
  JournalDataKind,
  JournalDataStatus,
  JournalMatch,
  JournalSearch,
  JournalSearchSummary,
  MetricRow,
  ScopusRow,
  SearchInput,
} from './types'

export const journalFinderApi = {
  status: () => api.get<FinderStatus>(API.journalFinder.status).then((r) => r.data),
  search: (input: SearchInput) =>
    api.post<JournalSearch>(API.journalFinder.searches, { ...input, consent: true }).then((r) => r.data),
  history: () => api.get<JournalSearchSummary[]>(API.journalFinder.searches).then((r) => r.data),
  byId: (id: string) => api.get<JournalSearch>(API.journalFinder.search(id)).then((r) => r.data),
  remove: (id: string) => api.delete(API.journalFinder.search(id)),
  advise: (id: string) => api.post<JournalAdvice>(API.journalFinder.advice(id)).then((r) => r.data),
  favorites: () => api.get<JournalMatch[]>(API.journalFinder.favorites).then((r) => r.data),
  setFavorite: (journalId: string, isFavorite: boolean) =>
    isFavorite ? api.put(API.journalFinder.favorite(journalId)) : api.delete(API.journalFinder.favorite(journalId)),
}

/** All under one user, so another account on the same device never sees them. */
export const journalFinderKeys = {
  all: (userId: string) => ['journal-finder', userId] as const,
  status: (userId: string) => ['journal-finder', userId, 'status'] as const,
  history: (userId: string) => ['journal-finder', userId, 'history'] as const,
  favorites: (userId: string) => ['journal-finder', userId, 'favorites'] as const,
}

/** The most rows the API takes at once (IMPORT_BATCH). */
const IMPORT_BATCH = 2_000

export const journalDataApi = {
  status: () => api.get<JournalDataStatus>(API.adminJournalData.status).then((r) => r.data),
  saveKey: (apiKey: string) => api.put(API.adminJournalData.openAlexKey, { apiKey }),
  deleteKey: () => api.delete(API.adminJournalData.openAlexKey),
  remove: (kind: JournalDataKind) => api.delete(API.adminJournalData.import(kind)),
  /** The old data stays in force until the last step succeeds. */
  async load(
    meta: { label: string; asOf: string },
    rows: { scopus: ScopusRow[] } | { metrics: MetricRow[] },
    onProgress: (share: number) => void,
  ): Promise<number> {
    const kind: JournalDataKind = 'scopus' in rows ? 'SCOPUS' : 'METRICS'
    const { data } = await api.post<{ id: string }>(API.adminJournalData.imports, { ...meta, kind, hasRights: true })
    const all = 'scopus' in rows ? rows.scopus : rows.metrics
    const key = 'scopus' in rows ? 'scopus' : 'metrics'
    for (let start = 0; start < all.length; start += IMPORT_BATCH) {
      await api.post(API.adminJournalData.importRows(data.id), { [key]: all.slice(start, start + IMPORT_BATCH) })
      onProgress(Math.min(1, (start + IMPORT_BATCH) / all.length))
    }
    const finished = await api.post<{ rowCount: number }>(API.adminJournalData.importFinish(data.id))
    return finished.data.rowCount
  },
}

export const journalDataKey = ['admin', 'journal-data'] as const
