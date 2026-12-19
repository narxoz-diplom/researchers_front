import type { LabColumn, Params } from './types'

/** What the user fills in for each analysis. Names are those of the API (data-lab/lab-offers.ts). */
export type FieldSpec =
  | { type: 'columns'; name: 'columns'; min: number; only?: 'numeric'; max?: number }
  | { type: 'column'; name: string; only?: 'numeric' | 'group'; isOptional?: boolean }
  | { type: 'choice'; name: string; options: string[] }
  | { type: 'number'; name: string; isOptional?: boolean }
  | { type: 'text'; name: string }
  | { type: 'blocks'; name: 'constructs' | 'factors'; hasMode: boolean; min: number }
  | { type: 'paths' }
  | { type: 'steps' }
  | { type: 'code'; language: 'python' | 'r' }

export const KIND_GROUPS: { id: string; kinds: string[] }[] = [
  { id: 'basic', kinds: ['descriptive', 'correlation'] },
  { id: 'compare', kinds: ['ttest', 'anova', 'nonparametric', 'chi_square'] },
  { id: 'models', kinds: ['regression', 'logistic', 'panel', 'learning'] },
  { id: 'scales', kinds: ['reliability', 'efa', 'cfa', 'pca', 'pls'] },
  { id: 'other', kinds: ['cluster', 'kappa', 'qualitative'] },
  { id: 'data', kinds: ['transform', 'python', 'r'] },
]

export const FREE_KINDS = ['descriptive', 'correlation']
/** FREE may try one advanced analysis on the sample data, but not these. */
export const NO_DEMO_KINDS = ['transform', 'python', 'r']

const numeric = { only: 'numeric' } as const
const group = { only: 'group' } as const

export function fieldsOf(kind: string, params: Params, isText: boolean): FieldSpec[] {
  switch (kind) {
    case 'descriptive':
      return [{ type: 'columns', name: 'columns', min: 1 }]
    case 'correlation':
      return [
        { type: 'columns', name: 'columns', min: 2, ...numeric },
        { type: 'choice', name: 'method', options: ['auto', 'pearson', 'spearman'] },
      ]
    case 'ttest':
      return [
        { type: 'choice', name: 'design', options: ['independent', 'paired', 'one'] },
        { type: 'column', name: 'value', ...numeric },
        ...(params.design === 'paired'
          ? [{ type: 'column', name: 'second', ...numeric } as const]
          : params.design === 'one'
            ? [{ type: 'number', name: 'mu' } as const]
            : [{ type: 'column', name: 'group', ...group } as const]),
      ]
    case 'anova':
      return [
        { type: 'column', name: 'value', ...numeric },
        { type: 'column', name: 'group', ...group },
        { type: 'column', name: 'second', ...group, isOptional: true },
      ]
    case 'nonparametric':
      return [
        { type: 'choice', name: 'design', options: ['mannwhitney', 'kruskal', 'wilcoxon', 'friedman'] },
        ...(params.design === 'wilcoxon' || params.design === 'friedman'
          ? [
              {
                type: 'columns',
                name: 'columns',
                min: params.design === 'wilcoxon' ? 2 : 3,
                max: params.design === 'wilcoxon' ? 2 : undefined,
                ...numeric,
              } as const,
            ]
          : [
              { type: 'column', name: 'value', ...numeric } as const,
              { type: 'column', name: 'group', ...group } as const,
            ]),
      ]
    case 'chi_square':
      return [
        { type: 'column', name: 'value', ...group },
        { type: 'column', name: 'group', ...group },
      ]
    case 'kappa':
      return [
        { type: 'column', name: 'value', ...group },
        { type: 'column', name: 'group', ...group },
      ]
    case 'regression':
      return [
        { type: 'column', name: 'value', ...numeric },
        { type: 'columns', name: 'columns', min: 1 },
      ]
    case 'logistic':
      return [
        { type: 'column', name: 'value', ...group },
        { type: 'columns', name: 'columns', min: 1 },
      ]
    case 'learning':
      return [
        { type: 'column', name: 'value' },
        { type: 'columns', name: 'columns', min: 1 },
      ]
    case 'panel':
      return [
        { type: 'column', name: 'value', ...numeric },
        { type: 'columns', name: 'columns', min: 1, ...numeric },
        { type: 'column', name: 'entity' },
        { type: 'column', name: 'time' },
      ]
    case 'reliability':
      return [{ type: 'columns', name: 'columns', min: 2, ...numeric }]
    case 'efa':
      return [
        { type: 'columns', name: 'columns', min: 3, ...numeric },
        { type: 'number', name: 'count', isOptional: true },
        { type: 'choice', name: 'rotation', options: ['oblimin', 'varimax'] },
      ]
    case 'pca':
      return [
        { type: 'columns', name: 'columns', min: 2, ...numeric },
        { type: 'number', name: 'count', isOptional: true },
      ]
    case 'cluster':
      return [
        { type: 'columns', name: 'columns', min: 2, ...numeric },
        { type: 'number', name: 'count', isOptional: true },
        { type: 'choice', name: 'method', options: ['kmeans', 'ward'] },
      ]
    case 'cfa':
      return [{ type: 'blocks', name: 'factors', hasMode: false, min: 1 }]
    case 'pls':
      return [{ type: 'blocks', name: 'constructs', hasMode: true, min: 2 }, { type: 'paths' }]
    case 'transform':
      return [{ type: 'steps' }]
    case 'python':
      return [{ type: 'code', language: 'python' }]
    case 'r':
      return [{ type: 'code', language: 'r' }]
    case 'qualitative':
      return [...(isText ? [] : [{ type: 'column', name: 'column' } as const]), { type: 'text', name: 'question' }]
    default:
      return []
  }
}

export const CODE_TEMPLATES: Record<'python' | 'r', string> = {
  python: 'print(df.describe())\n',
  r: 'print(summary(df))\n',
}

/** The first option of every choice, so nothing is left unsaid. */
export function defaultsOf(kind: string): Params {
  const params: Params = {}
  for (const field of fieldsOf(kind, {}, true)) {
    if (field.type === 'choice') params[field.name] = field.options[0]
    if (field.type === 'code') params.code = CODE_TEMPLATES[field.language]
  }
  return params
}

export interface Block {
  name: string
  items: string[]
  mode?: 'A' | 'B'
}
export interface Path {
  from: string
  to: string
}
export interface Moderation {
  predictor: string
  moderator: string
  to: string
}
export interface Step {
  op: string
  columns?: string[]
  name?: string
}

export const listOf = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])

/** Personal columns (IIN, e-mail, phone) are never offered for analysis. */
export function fits(column: LabColumn, only?: 'numeric' | 'group'): boolean {
  if (column.personal) return false
  if (only === 'numeric') return column.type === 'numeric'
  if (only === 'group') return column.grouping === true || (column.type === 'categorical' && column.unique <= 30)
  return true
}

/** What is still missing, as a key under `form.missing`; null when the analysis can run. */
export function missingIn(kind: string, params: Params, isText: boolean): string | null {
  for (const field of fieldsOf(kind, params, isText)) {
    if (field.type === 'columns' && listOf(params.columns).length < field.min) return 'columns'
    if (field.type === 'column' && !field.isOptional && !params[field.name]) return 'column'
    if (field.type === 'number' && !field.isOptional && typeof params[field.name] !== 'number') return 'number'
    if (field.type === 'code' && !String(params.code ?? '').trim()) return 'code'
    if (field.type === 'steps') {
      const steps = listOf<Step>(params.steps)
      if (!steps.length) return 'steps'
      if (steps.some((step) => step.op !== 'duplicates' && step.op !== 'dropMissing' && !step.columns?.length)) {
        return 'columns'
      }
      if (steps.some((step) => ['mean', 'sum'].includes(step.op) && !step.name?.trim())) return 'name'
    }
    if (field.type === 'blocks') {
      const blocks = listOf<Block>(params[field.name])
      if (blocks.length < field.min || blocks.some((block) => !block.name.trim() || !block.items.length)) {
        return 'blocks'
      }
    }
    if (field.type === 'paths') {
      const paths = listOf<Path>(params.paths)
      if (!paths.length || paths.some(({ from, to }) => !from || !to || from === to)) return 'paths'
      const moderations = listOf<Moderation>(params.moderations)
      if (moderations.some(({ predictor, moderator, to }) => !predictor || !moderator || !to)) return 'paths'
    }
  }
  return null
}

export const STEP_OPS = [
  'dropColumns',
  'duplicates',
  'dropMissing',
  'fillMean',
  'fillMedian',
  'dropOutliers',
  'reverse',
  'mean',
  'sum',
  'standardize',
  'log',
]
