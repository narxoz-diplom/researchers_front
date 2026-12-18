export const ARTICLE_TYPES = ['quantitative', 'qualitative', 'mixed', 'review'] as const
export type ArticleType = (typeof ARTICLE_TYPES)[number]

export type TextLanguage = 'en' | 'ru' | 'kk'

/** Text of a manuscript, one paragraph (DOCX) or one printed line (PDF) per line. */
export interface ExtractedText {
  text: string
  title?: string
  /** Tracked changes or comments left in a DOCX. */
  hasReviewMarks?: boolean
}

export type SectionId =
  | 'front'
  | 'abstract'
  | 'keywords'
  | 'introduction'
  | 'literature'
  | 'methods'
  | 'results'
  | 'discussion'
  | 'conclusion'
  | 'references'
  | 'other'

export interface Reference {
  raw: string
  year?: number
  doi?: string
  /** Surname of the first author, when the entry starts with one. */
  author?: string
}

export interface Citation {
  author: string
  year: number
}

export interface Manuscript {
  title?: string
  language: TextLanguage
  /** Text of every section found, by its kind. */
  sections: Partial<Record<SectionId, string>>
  /** Everything between the keywords and the reference list. */
  body: string
  wordCount: number
  keywords: string[]
  references: Reference[]
  citationStyle: 'numeric' | 'author-year' | 'none'
  numericCitations: Set<number>
  authorCitations: Citation[]
  fullText: string
  hasReviewMarks: boolean
  hasEnglishAbstract: boolean
}

export const CHECK_GROUPS = ['structure', 'content', 'references', 'statements', 'style'] as const
export type CheckGroup = (typeof CHECK_GROUPS)[number]

export type CheckStatus = 'fail' | 'warn' | 'pass'

export interface CheckResult {
  id: string
  group: CheckGroup
  status: CheckStatus
  /** Which text under `research.articleCheck.checks.<id>` describes the outcome. */
  note: string
  values?: Record<string, string | number>
  /** Places in the manuscript or entries of the reference list, shown as they are. */
  details?: string[]
}

export interface JournalLimits {
  maxWords?: number
  maxAbstractWords?: number
}

export interface ArticleReviewStatus {
  available: boolean
  limit: number
  remaining: number
}

export type IssueSeverity = 'critical' | 'major' | 'minor'

export interface ArticleReview {
  verdict: 'ready' | 'minor_revision' | 'major_revision' | 'not_ready'
  summary: string
  criteria: { criterion: string; score: number; comment: string }[]
  strengths: string[]
  issues: { severity: IssueSeverity; section: string; problem: string; quote?: string; fix: string }[]
  remaining: number
}

export interface ArticleReviewPayload {
  text: string
  articleType: ArticleType
  language: 'kk' | 'ru'
  journal?: string
  consent: true
}
