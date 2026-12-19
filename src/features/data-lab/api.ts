import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type {
  AnalysisDetail,
  AnalysisSummary,
  Interpretation,
  LabFile,
  LabFileDetail,
  LabHistoryRow,
  LabMessage,
  LabSettings,
  LabStats,
  LabStatus,
  Page,
  ProPayment,
  RunInput,
  Study,
  StudyInput,
  StudyListItem,
  StudySummary,
} from './types'

export type LabLang = 'kk' | 'ru'
const E = API.dataLab
const ADMIN = API.adminDataLab

export const dataLabApi = {
  status: () => api.get<LabStatus>(E.status).then((r) => r.data),
  declarePayment: () => api.post(E.payments),

  studies: () => api.get<StudyListItem[]>(E.projects).then((r) => r.data),
  createStudy: (input: StudyInput) => api.post<StudySummary>(E.projects, input).then((r) => r.data),
  updateStudy: (id: string, input: StudyInput) => api.put<StudySummary>(E.project(id), input).then((r) => r.data),
  study: (id: string) => api.get<Study>(E.project(id)).then((r) => r.data),
  removeStudy: (id: string) => api.delete(E.project(id)),

  upload: (studyId: string, file: File, lang: LabLang, onProgress: (share: number) => void) => {
    const form = new FormData()
    form.append('lang', lang)
    form.append('file', file)
    return api
      .post<LabFile>(E.projectFiles(studyId), form, {
        onUploadProgress: ({ progress }) => onProgress(progress ?? 0),
      })
      .then((r) => r.data)
  },
  addDemo: (studyId: string, lang: LabLang) => api.post<LabFile>(E.projectDemo(studyId), { lang }).then((r) => r.data),
  file: (id: string) => api.get<LabFileDetail>(E.file(id)).then((r) => r.data),
  fileContent: (id: string) => api.get<Blob>(E.fileContent(id), { responseType: 'blob' }).then((r) => r.data),
  removeFile: (id: string) => api.delete(E.file(id)),

  run: (studyId: string, input: RunInput, lang: LabLang) =>
    api.post<AnalysisSummary>(E.projectAnalyses(studyId), { ...input, lang }).then((r) => r.data),
  analyses: () => api.get<(AnalysisSummary & { topic: string })[]>(E.analyses).then((r) => r.data),
  analysis: (id: string) => api.get<AnalysisDetail>(E.analysis(id)).then((r) => r.data),
  removeAnalysis: (id: string) => api.delete(E.analysis(id)),
  interpret: (id: string, lang: LabLang) =>
    api.post<Interpretation>(E.interpretation(id), { lang }).then((r) => r.data),

  ask: (studyId: string, text: string, fileId: string | undefined, lang: LabLang) =>
    api.post<LabMessage[]>(E.projectMessages(studyId), { text, fileId, lang }).then((r) => r.data),
  report: (studyId: string, analysisIds: string[], format: 'docx' | 'xlsx', lang: LabLang) =>
    api
      .post<Blob>(E.projectReport(studyId), { analysisIds, format, lang }, { responseType: 'blob' })
      .then((r) => r.data),
}

export const adminDataLabApi = {
  settings: () => api.get<LabSettings>(ADMIN.settings).then((r) => r.data),
  saveSettings: (settings: LabSettings) => api.put<LabSettings>(ADMIN.settings, settings).then((r) => r.data),
  stats: (days: number) => api.get<LabStats>(ADMIN.stats, { params: { days } }).then((r) => r.data),
  analyses: (page: number) => api.get<Page<LabHistoryRow>>(ADMIN.analyses, { params: { page } }).then((r) => r.data),
  payments: (status: ProPayment['status'] | undefined, page: number) =>
    api.get<Page<ProPayment>>(ADMIN.payments, { params: { status, page } }).then((r) => r.data),
  decide: (id: string, action: 'confirm' | 'reject') => api.post(ADMIN.paymentAction(id, action)),
}

/** Own data is kept under the user, so another account on the same device never sees it. */
export const dataLabKeys = {
  all: (userId: string) => ['data-lab', userId] as const,
  status: (userId: string) => ['data-lab', userId, 'status'] as const,
  studies: (userId: string) => ['data-lab', userId, 'studies'] as const,
  study: (userId: string, id: string) => ['data-lab', userId, 'study', id] as const,
  file: (userId: string, id: string) => ['data-lab', userId, 'file', id] as const,
  history: (userId: string) => ['data-lab', userId, 'history'] as const,
  analysis: (userId: string, id: string) => ['data-lab', userId, 'analysis', id] as const,
  admin: ['admin-data-lab'] as const,
}
