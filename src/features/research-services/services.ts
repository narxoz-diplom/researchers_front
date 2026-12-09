import type { ComponentType } from 'react'
import {
  ChartColumn,
  ClipboardList,
  Compass,
  Database,
  Globe,
  GraduationCap,
  MessagesSquare,
  Mic,
  Network,
  Satellite,
  ScanText,
  Target,
  ThumbsUp,
} from 'lucide-react'
import type { CourseSectionCategory } from '@/features/courses/course-categories'

/**
 * Research services built on what the platform's courses teach: research design,
 * surveys and interviews, statistics in Python, models, publications — and digital
 * research on online and satellite data. Texts live in the translations under
 * `research.services.<id>`.
 * Keep the ids in sync with the API (research-services.constants.ts).
 */
export const RESEARCH_SERVICE_IDS = [
  'research-design',
  'survey',
  'interviews',
  'data-analysis',
  'qualitative',
  'model-testing',
  'market-research',
  'dissertation-support',
  'reviews-analysis',
  'web-scraping',
  'text-mining',
  'satellite-data',
  'secondary-data',
] as const

export type ResearchServiceId = (typeof RESEARCH_SERVICE_IDS)[number]

/** A request may also name no service: the client is not sure yet. */
export type ResearchRequestServiceId = ResearchServiceId | 'other'

export const RESEARCH_REQUEST_SERVICE_IDS: ResearchRequestServiceId[] = [
  ...RESEARCH_SERVICE_IDS,
  'other',
]

/** Page groups: classic fieldwork and analysis, and research on digital data. */
export const RESEARCH_SERVICE_GROUPS = ['classic', 'digital'] as const

export type ResearchServiceGroup = (typeof RESEARCH_SERVICE_GROUPS)[number]

export interface ResearchService {
  id: ResearchServiceId
  group: ResearchServiceGroup
  icon: ComponentType<{ className?: string }>
  /** Catalog section with the courses this service is built on. */
  courseCategory: CourseSectionCategory
}

export const RESEARCH_SERVICES: ResearchService[] = [
  { id: 'research-design', group: 'classic', icon: Compass, courseCategory: 'methods' },
  { id: 'survey', group: 'classic', icon: ClipboardList, courseCategory: 'methods' },
  { id: 'interviews', group: 'classic', icon: Mic, courseCategory: 'methods' },
  { id: 'data-analysis', group: 'classic', icon: ChartColumn, courseCategory: 'tools' },
  { id: 'qualitative', group: 'classic', icon: MessagesSquare, courseCategory: 'methods' },
  { id: 'model-testing', group: 'classic', icon: Network, courseCategory: 'tools' },
  { id: 'market-research', group: 'classic', icon: Target, courseCategory: 'methods' },
  { id: 'dissertation-support', group: 'classic', icon: GraduationCap, courseCategory: 'publication' },
  { id: 'reviews-analysis', group: 'digital', icon: ThumbsUp, courseCategory: 'tools' },
  { id: 'web-scraping', group: 'digital', icon: Globe, courseCategory: 'tools' },
  { id: 'text-mining', group: 'digital', icon: ScanText, courseCategory: 'tools' },
  { id: 'satellite-data', group: 'digital', icon: Satellite, courseCategory: 'tools' },
  { id: 'secondary-data', group: 'digital', icon: Database, courseCategory: 'tools' },
]

/** Services shown on the landing page teaser. */
export const FEATURED_RESEARCH_SERVICE_IDS: ResearchServiceId[] = [
  'survey',
  'data-analysis',
  'reviews-analysis',
  'satellite-data',
]

export const RESEARCH_DEADLINES = ['month', 'quarter', 'long', 'open'] as const

export type ResearchDeadline = (typeof RESEARCH_DEADLINES)[number]

/** Translation key of a service name; `other` is the «not sure yet» option, `transcription` a «Стенограмма» order. */
export function researchServiceTitleKey(id: string): string {
  if (id === 'other') return 'research.form.serviceOther'
  if (id === 'transcription') return 'research.transcription.title'
  return `research.services.${id}.title`
}

export function isResearchRequestServiceId(
  value: string | null | undefined,
): value is ResearchRequestServiceId {
  return (
    typeof value === 'string' &&
    (RESEARCH_REQUEST_SERVICE_IDS as string[]).includes(value)
  )
}
