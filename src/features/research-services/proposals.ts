/**
 * Commercial proposals offered for download on «Коммерциялық ұсыныстар».
 * Files live in `public/proposals/`; texts under `research.proposals.items.<id>`.
 * To add one: put the PDF there and add an entry here and in both locales.
 */
export type DocumentLanguage = 'ru' | 'kk'

export interface ProposalFile {
  /** Language of the document itself. */
  language: DocumentLanguage
  /** Public path of the file. */
  file: string
  /** Name the browser saves the file under. */
  downloadName: string
  sizeKb: number
}

export interface CommercialProposal {
  id: string
  /** One file per language the proposal is available in. */
  files: ProposalFile[]
}

export const COMMERCIAL_PROPOSALS: CommercialProposal[] = [
  {
    id: 'ai-in-research',
    files: [
      {
        language: 'ru',
        file: '/proposals/kp-ai-v-nauchnom-issledovanii.pdf',
        downloadName: 'КП — ИИ в научном исследовании.pdf',
        sizeKb: 296,
      },
    ],
  },
  {
    id: 'research-methods',
    files: [
      {
        language: 'ru',
        file: '/proposals/kp-metodologiya-i-analiz-dannyh.pdf',
        downloadName: 'КП — Методология научных исследований и анализ данных.pdf',
        sizeKb: 357,
      },
    ],
  },
  {
    id: 'practice-to-science',
    files: [
      {
        language: 'kk',
        file: '/proposals/kp-ot-praktiki-k-nauke-kk.pdf',
        downloadName: 'КҰ — Тәжірибеден ғылымға.pdf',
        sizeKb: 313,
      },
      {
        language: 'ru',
        file: '/proposals/kp-ot-praktiki-k-nauke-ru.pdf',
        downloadName: 'КП — От практики к науке.pdf',
        sizeKb: 234,
      },
    ],
  },
  {
    id: 'digital-data-analysis',
    files: [
      {
        language: 'ru',
        file: '/proposals/kp-cifrovye-metody-analiza-dannyh.pdf',
        downloadName: 'КП — Цифровые методы анализа данных для исследований.pdf',
        sizeKb: 314,
      },
    ],
  },
  {
    id: 'digital-data-analysis-short',
    files: [
      {
        language: 'ru',
        file: '/proposals/kp-cifrovye-metody-6-12-chasov.pdf',
        downloadName: 'КП — Цифровые методы анализа данных (6 и 12 часов).pdf',
        sizeKb: 301,
      },
    ],
  },
]
