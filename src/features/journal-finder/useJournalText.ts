import { useTranslation } from 'react-i18next'
import type { ExportTable } from './export'
import type { JournalMatch, JournalSearch } from './types'

const CARD = 'research.journalFinder.card'
const EXPORT = 'research.journalFinder.export'

/**
 * Numbers and dates look the same in Kazakh and Russian, but not every browser knows the Kazakh
 * formats («2026 M11 1»), so the Russian ones serve both.
 */
const DATE = new Intl.DateTimeFormat('ru', { day: '2-digit', month: '2-digit', year: 'numeric' })
const NUMBER = new Intl.NumberFormat('ru', { maximumFractionDigits: 2 })

export const formatDate = (iso: string) => DATE.format(new Date(iso))
export const formatNumber = (value: number) => NUMBER.format(value)

/** Journal facts in words, the same on the card, in the comparison and in exported files. */
export function useJournalText() {
  const { t, i18n } = useTranslation()
  const isKnown = (key: string) => i18n.exists(key)

  const country = (code: string | null) => {
    if (!code) return null
    try {
      const names = ['kk', 'ru'].includes(i18n.language) ? [i18n.language, 'ru'] : ['ru']
      const found = names.map((language) => new Intl.DisplayNames(language, { type: 'region' }).of(code))
      return found.find((name) => name && name !== code) ?? code
    } catch {
      return code
    }
  }

  const subjects = ({ subjects: names }: JournalMatch) =>
    names
      .map((name) => {
        const key = `research.journalFinder.subjects.${name}`
        return isKnown(key) ? t(key) : name
      })
      .join(', ')

  const apc = ({ details, isOpenAccess }: JournalMatch) => {
    if (!details) return '—'
    if (details.hasApc === false) return t(`${CARD}.apcFree`)
    if (details.apcPrice) {
      const price = `${formatNumber(details.apcPrice)} ${details.apcCurrency ?? ''}`.trim()
      return isOpenAccess ? price : t(`${CARD}.apcOptional`, { price })
    }
    return t(isOpenAccess ? `${CARD}.apcUnknown` : `${CARD}.apcSubscription`)
  }

  /** The journal's own page in Scopus when known, otherwise the official search of sources. */
  const scopusUrl = ({ scopus }: JournalMatch) =>
    scopus.sourceId ? `https://www.scopus.com/sourceid/${scopus.sourceId}` : 'https://www.scopus.com/sources'

  const sources = ({ scopus, metricsSource, metricsAsOf, details, isInDoaj, fetchedAt }: JournalMatch) =>
    [
      scopus.asOf ? t(`${CARD}.sourceScopus`, { date: formatDate(scopus.asOf) }) : t(`${CARD}.sourceScopusNone`),
      metricsSource && metricsAsOf && `${metricsSource} (${formatDate(metricsAsOf)})`,
      t(`${CARD}.sourceOpen`, {
        names: details && isInDoaj ? 'OpenAlex, DOAJ' : 'OpenAlex',
        date: formatDate(fetchedAt),
      }),
    ]
      .filter(Boolean)
      .join(' · ')

  const toTable = (search: JournalSearch, matches: JournalMatch[]): ExportTable => ({
    title: 'Scopus Journal Finder — Researchers.kz',
    notes: [
      search.input.title || search.input.abstract.slice(0, 200),
      t(`${EXPORT}.date`, { date: formatDate(search.createdAt) }),
      t(`${EXPORT}.note`),
    ],
    header: [
      t(`${CARD}.match`),
      t(`${EXPORT}.journal`),
      'ISSN',
      t(`${EXPORT}.publisher`),
      'Scopus',
      t(`${CARD}.quartile`),
      'CiteScore',
      t(`${CARD}.subject`),
      'Open Access',
      'APC',
      t(`${CARD}.weeks`),
      t(`${CARD}.perYear`),
      t(`${CARD}.website`),
      t(`${EXPORT}.sources`),
    ],
    rows: matches.map((journal) => [
      journal.score,
      journal.title,
      journal.issns.join(', '),
      journal.publisher,
      t(`${CARD}.scopus.${journal.scopus.state}`),
      journal.quartile,
      journal.details?.citeScore ?? null,
      subjects(journal),
      t(journal.isOpenAccess ? `${CARD}.openAccess` : `${CARD}.subscription`),
      apc(journal),
      journal.details?.weeksToPublish ?? null,
      journal.details?.worksPerYear ?? null,
      journal.website,
      sources(journal),
    ]),
  })

  return { country, subjects, apc, scopusUrl, sources, toTable }
}
