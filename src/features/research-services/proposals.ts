/**
 * Commercial proposals offered for download on «Коммерциялық ұсыныстар».
 * Files live in `public/proposals/`; texts under `research.proposals.items.<id>`.
 * To add one: put the PDF there and add an entry here and in both locales.
 */
export interface CommercialProposal {
  id: string
  /** Public path of the file. */
  file: string
  /** Name the browser saves the file under. */
  downloadName: string
  /** Language of the document itself. */
  documentLanguage: 'ru' | 'kk'
  sizeKb: number
}

export const COMMERCIAL_PROPOSALS: CommercialProposal[] = [
  {
    id: 'ai-in-research',
    file: '/proposals/kp-ai-v-nauchnom-issledovanii.pdf',
    downloadName: 'КП — ИИ в научном исследовании.pdf',
    documentLanguage: 'ru',
    sizeKb: 203,
  },
]
