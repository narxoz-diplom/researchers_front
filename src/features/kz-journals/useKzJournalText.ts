import { useTranslation } from 'react-i18next'
import type { ExportTable } from '@/features/journal-finder/export'
import { formatDate } from '@/features/journal-finder/useJournalText'
import type { KzListEntry, KzSearch, LocalText } from './types'

const CARD = 'research.kzJournals.card'
const EXPORT = 'research.kzJournals.export'

/** Facts of the official list in words, the same on the card and in exported files. */
export function useKzJournalText() {
  const { t, i18n } = useTranslation()

  const local = (text: LocalText) => (i18n.language === 'ru' ? text.ru : text.kk)

  /** «2026-07» → «07.2026», «2024 №3» → «№3 (2024)». */
  const moment = (value: string) => {
    const [year, rest] = value.split(/[- ]/)
    return value.includes('№') ? `${rest} (${year})` : `${rest}.${year}`
  }
  const period = ({ since, until }: KzListEntry) =>
    until
      ? t(`${CARD}.period`, { since: moment(since), until: moment(until) })
      : t(`${CARD}.since`, { since: moment(since) })

  const toTable = (search: KzSearch): ExportTable => ({
    title: `${t('research.kzJournals.title')} — Researchers.kz`,
    notes: [
      search.input.title || search.input.abstract.slice(0, 200),
      t('research.journalFinder.export.date', { date: formatDate(search.createdAt) }),
      t(`${EXPORT}.note`),
    ],
    header: [
      t(`${CARD}.match`),
      t(`${EXPORT}.journal`),
      t(`${EXPORT}.website`),
      'ISSN',
      t(`${EXPORT}.publisher`),
      t(`${EXPORT}.listed`),
      t(`${EXPORT}.reason`),
    ],
    rows: search.matches.map(({ journal, score, reason }) => [
      score,
      [journal.title, journal.siteTitle].filter(Boolean).join(' / '),
      journal.website,
      journal.issns.join(', '),
      local(journal.publisher),
      journal.entries
        .map((entry) => `${t(`${CARD}.list`, { list: entry.list })}: ${local(entry.field)}, ${period(entry)}`)
        .join('; '),
      reason,
    ]),
  })

  return { local, period, toTable }
}
