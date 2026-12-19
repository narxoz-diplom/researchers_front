import type { JournalSearchSummary } from '@/features/journal-finder/types'
import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { KzCatalog, KzSearch, KzSearchInput, KzStatus } from './types'

export const kzJournalsApi = {
  catalog: () => api.get<KzCatalog>(API.kzJournals.catalog).then((r) => r.data),
  status: () => api.get<KzStatus>(API.kzJournals.status).then((r) => r.data),
  search: (input: KzSearchInput) =>
    api.post<KzSearch>(API.kzJournals.searches, { ...input, consent: true }).then((r) => r.data),
  history: () => api.get<JournalSearchSummary[]>(API.kzJournals.searches).then((r) => r.data),
  byId: (id: string) => api.get<KzSearch>(API.kzJournals.search(id)).then((r) => r.data),
  remove: (id: string) => api.delete(API.kzJournals.search(id)),
  favorites: () => api.get<string[]>(API.kzJournals.favorites).then((r) => r.data),
  setFavorite: (journalId: string, isFavorite: boolean) =>
    isFavorite ? api.put(API.kzJournals.favorite(journalId)) : api.delete(API.kzJournals.favorite(journalId)),
}

/** Own data is kept under the user, so another account on the same device never sees it. */
export const kzJournalsKeys = {
  catalog: ['kz-journals', 'catalog'] as const,
  status: (userId: string) => ['kz-journals', userId, 'status'] as const,
  history: (userId: string) => ['kz-journals', userId, 'history'] as const,
  favorites: (userId: string) => ['kz-journals', userId, 'favorites'] as const,
}
