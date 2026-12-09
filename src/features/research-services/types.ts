import type { ResearchDeadline, ResearchRequestServiceId } from './services'

export type ResearchRequestStatus = 'NEW' | 'IN_PROGRESS' | 'DONE' | 'REJECTED'

export const RESEARCH_REQUEST_STATUSES: ResearchRequestStatus[] = [
  'NEW',
  'IN_PROGRESS',
  'DONE',
  'REJECTED',
]

export interface ResearchRequestPayload {
  serviceId: ResearchRequestServiceId
  fullName: string
  email: string
  phone?: string
  organization?: string
  problem: string
  goal: string
  dataInfo?: string
  deadline?: ResearchDeadline
  language: 'ru' | 'kk'
  consent: true
  /** Hidden anti-spam field: always empty for people. */
  website?: string
}

export interface ResearchRequest {
  id: string
  serviceId: string
  fullName: string
  email: string
  phone: string | null
  organization: string | null
  problem: string
  goal: string
  dataInfo: string | null
  deadline: ResearchDeadline | null
  language: string
  status: ResearchRequestStatus
  adminNote: string | null
  userId: string | null
  createdAt: string
  updatedAt: string
}

export type ResearchRequestStats = Record<ResearchRequestStatus, number>
