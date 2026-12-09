import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type {
  ResearchRequest,
  ResearchRequestPayload,
  ResearchRequestStats,
  ResearchRequestStatus,
  TranscriptionRequestPayload,
} from './types'

export const researchRequestsApi = {
  create: (payload: ResearchRequestPayload) =>
    api
      .post<{ id: string; createdAt: string }>(API.researchRequests.create, payload)
      .then((r) => r.data),
  createTranscription: (payload: TranscriptionRequestPayload) =>
    api
      .post<{ id: string; createdAt: string }>(API.researchRequests.createTranscription, payload)
      .then((r) => r.data),
  adminList: (status?: ResearchRequestStatus) =>
    api
      .get<ResearchRequest[]>(API.researchRequests.adminList, {
        params: status ? { status } : undefined,
      })
      .then((r) => r.data),
  adminStats: () =>
    api.get<ResearchRequestStats>(API.researchRequests.adminStats).then((r) => r.data),
  adminUpdate: (id: string, patch: { status?: ResearchRequestStatus; adminNote?: string }) =>
    api.patch<ResearchRequest>(API.researchRequests.adminUpdate(id), patch).then((r) => r.data),
}
