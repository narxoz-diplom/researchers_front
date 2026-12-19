import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, BadgeCheck, ExternalLink, Heart, HelpCircle, Lock, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { JournalMatch, ScopusState } from '../types'
import { formatNumber, useJournalText } from '../useJournalText'

const BASE = 'research.journalFinder.card'

const STATE_STYLE: Record<ScopusState, string> = {
  verified: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  verification_required: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  not_found: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  inactive: 'border-destructive/30 bg-destructive/10 text-destructive',
  discontinued: 'border-destructive/30 bg-destructive/10 text-destructive',
}

interface Props {
  journal: JournalMatch
  isFavorite: boolean
  onFavorite: (isFavorite: boolean) => void
  /** Absent when the plan has no comparison or the list is a warning. */
  compare?: { isChosen: boolean; isFull: boolean; onToggle: () => void }
}

export function JournalCard({ journal, isFavorite, onFavorite, compare }: Props) {
  const { t } = useTranslation()
  const text = useJournalText()
  const compareId = useId()
  const { details, scopus } = journal

  return (
    <article className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-4">
        {journal.score !== null && (
          <div className="shrink-0 text-center">
            <p className="text-2xl font-bold tabular-nums text-primary">{journal.score}%</p>
            <p className="text-xs text-muted-foreground">{t(`${BASE}.match`)}</p>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-lg font-semibold leading-snug">{journal.title}</h3>
          <p className="mt-0.5 break-words text-sm text-muted-foreground">
            {[journal.publisher, text.country(journal.country)].filter(Boolean).join(' · ') || '—'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
            <span className={cn('rounded-full border px-2.5 py-1', STATE_STYLE[scopus.state])}>
              <StateIcon state={scopus.state} />
              {t(`${BASE}.scopus.${scopus.state}`)}
            </span>
            {journal.quartile && (
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-primary">
                {journal.quartile}
              </span>
            )}
            <span className="rounded-full border px-2.5 py-1">
              {t(journal.isOpenAccess ? `${BASE}.openAccess` : `${BASE}.subscription`)}
            </span>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-pressed={isFavorite}
          aria-label={t(isFavorite ? `${BASE}.removeFavorite` : `${BASE}.addFavorite`)}
          onClick={() => onFavorite(!isFavorite)}
        >
          <Heart className={cn('h-5 w-5', isFavorite && 'fill-primary text-primary')} />
        </Button>
      </div>

      {journal.isSuspectedHijacked && (
        <p className="mt-4 flex gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          {t(`${BASE}.hijacked`)}
        </p>
      )}
      {details?.reason && <p className="mt-4 text-sm leading-relaxed">{details.reason}</p>}

      <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <Fact name={t(`${BASE}.issn`)}>{journal.issns.join(', ')}</Fact>
        <Fact name={t(`${BASE}.subject`)}>{text.subjects(journal) || '—'}</Fact>
        <Fact name={t(`${BASE}.quartile`)}>{journal.quartile ?? t(`${BASE}.unknown`)}</Fact>
        {details && (
          <>
            <Fact name="CiteScore">
              {details.citeScore !== null && scopus.sourceId ? (
                // Elsevier asks for the value to link to the title's page in Scopus.
                <Outside href={text.scopusUrl(journal)}>{formatNumber(details.citeScore)}</Outside>
              ) : details.citeScore !== null ? (
                formatNumber(details.citeScore)
              ) : (
                <Outside href={text.scopusUrl(journal)}>{t(`${BASE}.seeScopus`)}</Outside>
              )}
            </Fact>
            <Fact name={t(`${BASE}.apc`)}>
              {details.apcUrl ? <Outside href={details.apcUrl}>{text.apc(journal)}</Outside> : text.apc(journal)}
            </Fact>
            <Fact name={t(`${BASE}.weeks`)}>
              {details.weeksToPublish
                ? t(`${BASE}.weeksValue`, { weeks: details.weeksToPublish })
                : t(`${BASE}.unknown`)}
            </Fact>
            <Fact name={t(`${BASE}.perYear`)}>
              {details.worksPerYear === null ? t(`${BASE}.unknown`) : formatNumber(details.worksPerYear)}
            </Fact>
            <Fact name="h-index">{details.hIndex ?? t(`${BASE}.unknown`)}</Fact>
            {details.sjr !== null && <Fact name="SJR">{formatNumber(details.sjr)}</Fact>}
          </>
        )}
      </dl>

      {journal.topics.length > 0 && (
        <div className="mt-4 text-sm">
          <p className="text-muted-foreground">{t(`${BASE}.scope`)}</p>
          <p className="mt-1 leading-relaxed">{journal.topics.slice(0, 6).join(' · ')}</p>
        </div>
      )}

      {details && details.similarWorks.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-medium text-primary">
            {t(`${BASE}.similar`, { total: details.similarWorks.length })}
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {details.similarWorks.map((work) => (
              <li key={work.url}>
                <Outside href={work.url}>{work.title}</Outside>
                {work.year && <span className="text-muted-foreground"> ({work.year})</span>}
              </li>
            ))}
          </ul>
        </details>
      )}

      {journal.locked && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          {t(`${BASE}.locked`)}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-sm">
        {journal.website && <Outside href={journal.website}>{t(`${BASE}.website`)}</Outside>}
        {journal.aimsUrl && <Outside href={journal.aimsUrl}>Aims &amp; Scope</Outside>}
        {details?.instructionsUrl && <Outside href={details.instructionsUrl}>{t(`${BASE}.instructions`)}</Outside>}
        <Outside href={text.scopusUrl(journal)}>{t(`${BASE}.checkScopus`)}</Outside>
        {compare && (
          <label htmlFor={compareId} className="flex cursor-pointer items-center gap-2 sm:ml-auto">
            <input
              id={compareId}
              type="checkbox"
              checked={compare.isChosen}
              disabled={!compare.isChosen && compare.isFull}
              onChange={compare.onToggle}
              className="h-4 w-4 accent-primary"
            />
            {t(`${BASE}.compare`)}
          </label>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{text.sources(journal)}</p>
    </article>
  )
}

function StateIcon({ state }: { state: ScopusState }) {
  const Icon =
    state === 'verified'
      ? BadgeCheck
      : state === 'verification_required' || state === 'not_found'
        ? HelpCircle
        : AlertTriangle
  return <Icon className="-mt-0.5 mr-1 inline h-3.5 w-3.5" />
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="break-words font-medium">{children}</dd>
    </div>
  )
}

function Outside({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
      {children}
      <ExternalLink className="-mt-0.5 ml-1 inline h-3 w-3" />
    </a>
  )
}
