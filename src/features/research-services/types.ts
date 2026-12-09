import type { ResearchDeadline, ResearchRequestServiceId } from './services'
import type { TranscriptionDeadline, TranscriptionLanguage } from './transcription'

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

export interface TranscriptionRequestPayload {
  fullName: string
  email: string
  phone?: string
  organization?: string
  /** Link to the audio or video, open to anyone with the link. */
  mediaUrl: string
  mediaLanguage: TranscriptionLanguage
  durationMinutes?: number
  deadline?: TranscriptionDeadline
  details?: string
  language: 'ru' | 'kk'
  consent: true
  website?: string
}

/** A request from the inbox: a research request, or a transcription (`serviceId: 'transcription'`). */
export interface ResearchRequest {
  id: string
  serviceId: string
  fullName: string
  email: string
  phone: string | null
  organization: string | null
  problem: string | null
  goal: string | null
  /** For a transcription: the client's wishes. */
  dataInfo: string | null
  deadline: ResearchDeadline | TranscriptionDeadline | null
  mediaUrl: string | null
  mediaLanguage: TranscriptionLanguage | null
  durationMinutes: number | null
  language: string
  status: ResearchRequestStatus
  adminNote: string | null
  userId: string | null
  createdAt: string
  updatedAt: string
}

export type ResearchRequestStats = Record<ResearchRequestStatus, number>
