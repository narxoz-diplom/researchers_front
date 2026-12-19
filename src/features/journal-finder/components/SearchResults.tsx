import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { AlertTriangle, FileSpreadsheet, FileText, GitCompareArrows, Loader2, Lock, Sparkles, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { journalFinderApi } from '../api'
import { downloadXlsx, printTable } from '../export'
import { QUARTILES, type JournalAdvice, type JournalMatch, type JournalSearch } from '../types'
import { formatNumber, useJournalText } from '../useJournalText'
import { JournalCard } from './JournalCard'

const BASE = 'research.journalFinder.results'
const MAX_COMPARED = 4

interface Props {
  search: JournalSearch
  favorites: Set<string>
  onFavorite: (journalId: string, isFavorite: boolean) => void
}

export function SearchResults({ search, favorites, onFavorite }: Props) {
  const { t } = useTranslation()
  const text = useJournalText()
  const [filters, setFilters] = useState({ quartile: '', publisher: '', apc: '', subject: '' })
  const [compared, setCompared] = useState<string[]>([])
  const [isComparing, setIsComparing] = useState(false)

  const shown = search.matches.filter(
    (journal) =>
      (!filters.quartile || journal.quartile === filters.quartile) &&
      (!filters.publisher || journal.publisher === filters.publisher) &&
      (!filters.subject || journal.subjects.includes(filters.subject)) &&
      (!filters.apc || apcKind(journal) === filters.apc),
  )
  const hidden = search.total - search.matches.length
  const card = (journal: JournalMatch) => ({
    journal,
    isFavorite: favorites.has(journal.id),
    onFavorite: (isFavorite: boolean) => onFavorite(journal.id, isFavorite),
  })

  const exportXlsx = () =>
    downloadXlsx(text.toTable(search, shown), `journals-${search.createdAt.slice(0, 10)}.xlsx`).catch(() =>
      toast.error(t(`${BASE}.exportFailed`)),
    )

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(`${BASE}.title`)}</h2>
        {search.input.title && <p className="mt-2 break-words font-medium">{search.input.title}</p>}
        <p className="mt-1 text-sm text-muted-foreground">{t(`${BASE}.total`, { total: search.total })}</p>

        <div className="mt-4 rounded-xl border bg-muted/30 px-4 py-3 text-sm leading-relaxed">
          <p className="text-muted-foreground">{t(`${BASE}.understood`)}</p>
          <p className="mt-1">{search.query}</p>
          {search.keywords.length > 0 && <p className="mt-1 text-muted-foreground">{search.keywords.join(' · ')}</p>}
        </div>
        {!search.scopusChecked && search.total > 0 && <Notice>{t(`${BASE}.notChecked`)}</Notice>}
        {!search.aiUsed && search.total > 0 && <Notice>{t(`${BASE}.noAi`)}</Notice>}
      </section>

      {search.total === 0 ? (
        <p className="rounded-2xl border bg-card p-6 text-sm leading-relaxed">{t(`${BASE}.empty`)}</p>
      ) : (
        <>
          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Filter
                label={t(`${BASE}.filters.quartile`)}
                value={filters.quartile}
                options={QUARTILES.filter((item) => search.matches.some(({ quartile }) => quartile === item))}
                onChange={(quartile) => setFilters({ ...filters, quartile })}
              />
              <Filter
                label={t(`${BASE}.filters.publisher`)}
                value={filters.publisher}
                options={distinct(search.matches.map(({ publisher }) => publisher))}
                onChange={(publisher) => setFilters({ ...filters, publisher })}
              />
              {search.isPro && (
                <Filter
                  label="APC"
                  value={filters.apc}
                  options={distinct(search.matches.map(apcKind))}
                  name={(kind) => t(`${BASE}.filters.apc.${kind}`)}
                  onChange={(apc) => setFilters({ ...filters, apc })}
                />
              )}
              <Filter
                label={t(`${BASE}.filters.subject`)}
                value={filters.subject}
                options={distinct(search.matches.flatMap(({ subjects }) => subjects))}
                name={(subject) => t(`research.journalFinder.subjects.${subject}`, { defaultValue: subject })}
                onChange={(subject) => setFilters({ ...filters, subject })}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {search.isPro ? (
                <>
                  <Button type="button" variant="outline" className="gap-2" onClick={() => void exportXlsx()}>
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    title={t(`${BASE}.pdfHint`)}
                    onClick={() => printTable(text.toTable(search, shown))}
                  >
                    <FileText className="h-4 w-4" />
                    PDF
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    disabled={compared.length < 2}
                    aria-expanded={isComparing}
                    onClick={() => setIsComparing(!isComparing)}
                  >
                    <GitCompareArrows className="h-4 w-4" />
                    {t(`${BASE}.compare`, { chosen: compared.length, limit: MAX_COMPARED })}
                  </Button>
                </>
              ) : (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock className="h-4 w-4 shrink-0" />
                  {t(`${BASE}.proTools`)}
                </p>
              )}
            </div>
            {isComparing && compared.length >= 2 && (
              <Comparison
                journals={search.matches.filter(({ id }) => compared.includes(id))}
                onClose={() => setIsComparing(false)}
              />
            )}
          </section>

          <section className="flex flex-col gap-4" aria-live="polite">
            {shown.length === 0 && <p className="text-sm text-muted-foreground">{t(`${BASE}.nothingLeft`)}</p>}
            {shown.map((journal) => (
              <JournalCard
                key={journal.id}
                {...card(journal)}
                compare={
                  search.isPro
                    ? {
                        isChosen: compared.includes(journal.id),
                        isFull: compared.length >= MAX_COMPARED,
                        onToggle: () =>
                          setCompared((ids) =>
                            ids.includes(journal.id) ? ids.filter((id) => id !== journal.id) : [...ids, journal.id],
                          ),
                      }
                    : undefined
                }
              />
            ))}
            {hidden > 0 && (
              <p className="flex items-start gap-2 rounded-2xl border border-dashed bg-muted/30 p-5 text-sm leading-relaxed">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                {t(`${BASE}.more`, { hidden })}
              </p>
            )}
          </section>
        </>
      )}

      {search.warnings.length > 0 && (
        <section className="flex flex-col gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-xl font-semibold text-destructive">
              <AlertTriangle className="h-5 w-5" />
              {t(`${BASE}.warningsTitle`)}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{t(`${BASE}.warningsText`)}</p>
          </div>
          {search.warnings.map((journal) => (
            <JournalCard key={journal.id} {...card(journal)} />
          ))}
        </section>
      )}

      {search.total > 0 && <Advisor search={search} />}
    </div>
  )
}

/** The same facts of several journals next to each other. */
function Comparison({ journals, onClose }: { journals: JournalMatch[]; onClose: () => void }) {
  const { t } = useTranslation()
  const text = useJournalText()
  const CARD = 'research.journalFinder.card'
  const lines: [string, (journal: JournalMatch) => string][] = [
    [t(`${CARD}.match`), ({ score }) => (score === null ? '—' : `${score}%`)],
    ['Scopus', ({ scopus }) => t(`${CARD}.scopus.${scopus.state}`)],
    [t(`${CARD}.quartile`), ({ quartile }) => quartile ?? '—'],
    ['CiteScore', ({ details }) => (details?.citeScore ? formatNumber(details.citeScore) : '—')],
    [t('research.journalFinder.export.publisher'), ({ publisher }) => publisher ?? '—'],
    [t(`${CARD}.subject`), (journal) => text.subjects(journal) || '—'],
    ['Open Access', ({ isOpenAccess }) => t(isOpenAccess ? `${CARD}.openAccess` : `${CARD}.subscription`)],
    ['APC', text.apc],
    [
      t(`${CARD}.weeks`),
      ({ details }) => (details?.weeksToPublish ? t(`${CARD}.weeksValue`, { weeks: details.weeksToPublish }) : '—'),
    ],
    [t(`${CARD}.perYear`), ({ details }) => (details?.worksPerYear ? formatNumber(details.worksPerYear) : '—')],
    ['h-index', ({ details }) => String(details?.hIndex ?? '—')],
  ]
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{t(`${BASE}.compareTitle`)}</h3>
        <Button type="button" variant="ghost" size="icon" aria-label={t(`${BASE}.close`)} onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-b align-top">
              <td className="w-36 p-2" />
              {journals.map(({ id, title }) => (
                <th key={id} scope="col" className="min-w-36 p-2 font-semibold">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map(([name, value]) => (
              <tr key={name} className="border-b align-top last:border-0">
                <th scope="row" className="p-2 font-normal text-muted-foreground">
                  {name}
                </th>
                {journals.map((journal) => (
                  <td key={journal.id} className="p-2">
                    {value(journal)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Advisor({ search }: { search: JournalSearch }) {
  const { t } = useTranslation()
  const ADVISOR = 'research.journalFinder.advisor'
  const request = useMutation({ mutationFn: () => journalFinderApi.advise(search.id) })
  const advice: JournalAdvice | null = request.data ?? search.advice
  // What the journals published comes from data, not from AI.
  const withWorks = search.matches.filter(({ details }) => details && details.similarWorks.length > 0).slice(0, 5)

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <Sparkles className="h-5 w-5 text-primary" />
        AI Research Advisor
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t(`${ADVISOR}.text`)}</p>

      {!search.isPro ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-muted/60 px-4 py-3 text-sm">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          {t(`${ADVISOR}.pro`)}
        </p>
      ) : !advice ? (
        <div className="mt-5">
          <Button type="button" className="gap-2" disabled={request.isPending} onClick={() => request.mutate()}>
            {request.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {t(request.isPending ? `${ADVISOR}.running` : `${ADVISOR}.start`)}
          </Button>
          {request.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {t(`${ADVISOR}.error`)}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-6 text-sm leading-relaxed" aria-live="polite">
          <JournalTexts title={t(`${ADVISOR}.bestFit`)} items={advice.bestFit} />
          {advice.q1Outlook && (
            <div>
              <h3 className="text-base font-semibold">{t(`${ADVISOR}.q1`)}</h3>
              <p className="mt-2">{advice.q1Outlook}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t(`${ADVISOR}.q1Note`)}</p>
            </div>
          )}
          <JournalTexts title={t(`${ADVISOR}.adaptation`)} items={advice.adaptation} />
          {advice.keywords.length > 0 && (
            <div>
              <h3 className="text-base font-semibold">{t(`${ADVISOR}.keywords`)}</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {advice.keywords.map(({ current, suggested, why }) => (
                  <li key={suggested}>
                    {current && <span className="text-muted-foreground line-through">{current}</span>}
                    {current && ' → '}
                    <span className="font-medium">{suggested}</span>
                    {why && <span className="text-muted-foreground"> — {why}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {withWorks.length > 0 && (
            <div>
              <h3 className="text-base font-semibold">{t(`${ADVISOR}.published`)}</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {withWorks.map(({ id, title, details }) => (
                  <li key={id}>
                    <span className="font-medium">{title}:</span>{' '}
                    <a
                      href={details?.similarWorks[0].url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      {details?.similarWorks[0].title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{t(`${ADVISOR}.disclaimer`)}</p>
        </div>
      )}
    </section>
  )
}

function JournalTexts({ title, items }: { title: string; items: JournalAdvice['bestFit'] }) {
  if (items.length === 0) return null
  return (
    <div>
      <h3 className="text-base font-semibold">{title}</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.journalId}>
            <span className="font-medium">{item.title}.</span> {item.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Filter<T extends string>({
  label,
  value,
  options,
  name = (option) => option,
  onChange,
}: {
  label: string
  value: string
  options: T[]
  name?: (option: T) => string
  onChange: (value: string) => void
}) {
  if (options.length < 2 && !value) return null
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 max-w-full rounded-lg border bg-background px-2.5 text-sm sm:max-w-56"
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {name(option)}
        </option>
      ))}
    </select>
  )
}

function Notice({ children }: { children: string }) {
  return (
    <p className="mt-3 flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      {children}
    </p>
  )
}

function apcKind({ details, isOpenAccess }: JournalMatch): 'free' | 'paid' | 'optional' | 'unknown' {
  if (details?.hasApc === false) return 'free'
  if (!isOpenAccess) return 'optional'
  return details?.hasApc || details?.apcPrice ? 'paid' : 'unknown'
}

function distinct<T extends string>(values: (T | null)[]): T[] {
  return [...new Set(values.filter((value): value is T => Boolean(value)))].sort()
}
