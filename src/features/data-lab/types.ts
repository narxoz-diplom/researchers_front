export interface LabLimits {
  aiPerDay: number
  runsPerDay: number
  files: number
  fileMb: number
  keepDays: number
}

export interface LabStatus {
  isPro: boolean
  expiresAt: string | null
  limits: LabLimits
  used: { ai: number; runs: number; files: number }
  formats: string[]
  demoAvailable: boolean
  aiAvailable: boolean
  labAvailable: boolean
  plans: { free: LabLimits; pro: LabLimits }
  offer: { price: number; days: number } | null
  pendingPayment: { amount: number; createdAt: string } | null
}

export interface StudyInput {
  topic: string
  goal?: string
}

export interface StudySummary {
  id: string
  topic: string
  goal: string
  updatedAt: string
}

export interface StudyListItem extends StudySummary {
  files: number
  analyses: number
}

export interface LabFile {
  id: string
  name: string
  size: number
  isText: boolean
  isDemo: boolean
  createdAt: string
  expiresAt: string
}

export interface LabColumn {
  name: string
  label: string
  type: 'numeric' | 'categorical' | 'text' | 'date'
  missing: number
  unique: number
  personal: 'email' | 'iin' | 'phone' | 'name' | null
  grouping?: boolean
  scale?: boolean
  min?: number
  max?: number
  mean?: number
  sd?: number
  outliers?: number
}

export interface TableProfile {
  kind: 'table'
  rows: number
  duplicates: number
  missingCells: number
  columns: LabColumn[]
  preview: string[][]
}

export interface TextProfile {
  kind: 'text'
  characters: number
  words: number
  preview: string
}

export interface LabFileDetail extends LabFile {
  profile: TableProfile | TextProfile
}

export interface LabChartData {
  title: string
  png?: string
  plotly?: string
}

export interface LabResult {
  title: string
  method: { name: string; why: string }
  n: number | null
  checks: { name: string; status: 'ok' | 'warn' | 'fail' | 'info'; text: string }[]
  tables: { title: string; columns: string[]; rows: string[][]; note: string }[]
  charts: LabChartData[]
  summary: string[]
  recommendations: string[]
  code: { python: string; r: string; spss: string }
  output?: string
  failed?: string
}

export interface AnalysisSummary {
  id: string
  projectId: string
  fileId: string | null
  fileName: string
  kind: string
  title: string
  status: 'RUNNING' | 'DONE' | 'FAILED'
  error: string | null
  isDemo: boolean
  createdAt: string
  expiresAt: string
}

export interface Interpretation {
  paragraphs: string[]
  next: string[]
}

export type Params = Record<string, unknown>

export interface AnalysisDetail extends AnalysisSummary {
  params: Params
  result: LabResult | null
  interpretation: Interpretation | null
}

export interface LabOffer {
  kind: string
  params: Params
  why: string
}

export interface LabMessage {
  id: string
  fromUser: boolean
  text: string
  offers: LabOffer[]
  createdAt: string
}

export interface Study extends StudySummary {
  files: LabFile[]
  analyses: AnalysisSummary[]
  messages: LabMessage[]
}

export interface RunInput {
  fileId: string
  kind: string
  params: Params
  consent?: boolean
}

export interface LabSettings {
  free: LabLimits
  pro: LabLimits
  proPrice: number | null
  proDays: number
}

export interface LabStats {
  labAvailable: boolean
  totals: {
    users: number
    runs: number
    aiRequests: number
    tokens: number
    files: number
    storageBytes: number
    proUsers: number
    paidAmount: number
    paidCount: number
    pendingPayments: number
  }
  days: { day: string; users: number; runs: number; aiRequests: number }[]
  kinds: { kind: string; done: number; failed: number }[]
  users: {
    id: string
    email: string
    fullName: string
    proUntil: string | null
    files: number
    runs: number
    aiRequests: number
    tokens: number
  }[]
}

export interface ProPayment {
  id: string
  amount: number
  days: number
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED'
  createdAt: string
  reviewedAt: string | null
  email: string
  fullName: string
  reviewedBy: string | null
}

export interface LabHistoryRow {
  id: string
  kind: string
  status: AnalysisSummary['status']
  isDemo: boolean
  email: string
  createdAt: string
  seconds: number | null
}

export interface Page<T> {
  data: T[]
  meta: { total: number; page: number; pageSize: number }
}
