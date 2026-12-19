import { useTranslation } from 'react-i18next'
import { ExternalLink, Heart } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { KzJournal, KzListEntry } from '../types'
import { useKzJournalText } from '../useKzJournalText'

const BASE = 'research.kzJournals.card'

const STATE_STYLE: Record<KzListEntry['state'], string> = {
  current: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  upcoming: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  ended: 'border-destructive/30 bg-destructive/10 text-destructive',
}

interface Props {
  journal: KzJournal
  score?: number
  reason?: string | null
  isFavorite: boolean
  /** Absent for guests: favourites belong to an account. */
  onFavorite?: (isFavorite: boolean) => void
}

export function KzJournalCard({ journal, score, reason, isFavorite, onFavorite }: Props) {
  const { t } = useTranslation()
  const { local, period } = useKzJournalText()
  const { title, siteTitle, formerTitle, website, issns, entries } = journal

  return (
    <article className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-4">
        {score !== undefined && (
          <div className="shrink-0 text-center">
            <p className="text-2xl font-bold tabular-nums text-primary">{score}%</p>
            <p className="text-xs text-muted-foreground">{t(`${BASE}.match`)}</p>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-lg font-semibold leading-snug">{title}</h3>
          {siteTitle && <p className="mt-0.5 break-words text-sm font-medium">{siteTitle}</p>}
          <p className="mt-0.5 break-words text-sm text-muted-foreground">
            {[local(journal.publisher), issns.length > 0 && `ISSN ${issns.join(', ')}`].filter(Boolean).join(' · ')}
          </p>
          {formerTitle && (
            <p className="mt-1 break-words text-xs text-muted-foreground">
              {t(`${BASE}.former`, { title: formerTitle })}
            </p>
          )}
        </div>
        {onFavorite && (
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
        )}
      </div>

      {reason && <p className="mt-4 text-sm leading-relaxed">{reason}</p>}

      <ul className="mt-4 flex flex-col gap-2 text-sm">
        {entries.map((entry) => (
          <li
            key={`${entry.list}-${entry.field.kk}-${entry.since}`}
            className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1"
          >
            <span
              className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium', STATE_STYLE[entry.state])}
            >
              {t(`${BASE}.list`, { list: entry.list })}
              {entry.state !== 'current' && ` · ${t(`${BASE}.states.${entry.state}`)}`}
            </span>
            <span className="min-w-0 break-words" title={t(`${BASE}.orders`, { orders: entry.orders.join('; ') })}>
              {local(entry.field)}
              <span className="text-muted-foreground"> — {period(entry)}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 text-sm">
        {website ? (
          <>
            <a href={website} target="_blank" rel="noreferrer" className={cn(buttonVariants(), 'gap-2')}>
              {t(journal.isPublisherPage ? `${BASE}.publisherPage` : `${BASE}.open`)}
              <ExternalLink className="h-4 w-4" />
            </a>
            <span className="min-w-0 break-all text-muted-foreground">{new URL(website).hostname}</span>
          </>
        ) : (
          <p className="text-muted-foreground">{t(`${BASE}.noWebsite`)}</p>
        )}
        {journal.siteIssue && (
          <p className="w-full text-xs text-muted-foreground">{t(`${BASE}.issues.${journal.siteIssue}`)}</p>
        )}
      </div>
    </article>
  )
}
