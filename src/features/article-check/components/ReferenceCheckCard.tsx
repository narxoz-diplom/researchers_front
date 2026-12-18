import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookMarked } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { REFERENCE_STATUSES, checkReferenceList, type ReferenceCheck, type ReferenceStatus } from '../crossref'
import type { Reference } from '../types'

const STATUS_COLOR: Record<ReferenceStatus, string> = {
  retracted: 'bg-destructive/10 text-destructive',
  notFound: 'bg-destructive/10 text-destructive',
  mismatch: 'bg-destructive/10 text-destructive',
  unmatched: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  failed: 'bg-muted text-muted-foreground',
  elsewhere: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  ok: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
}

/** Looks the reference list up in Crossref to catch made-up, wrong and retracted entries. */
export function ReferenceCheckCard({ references }: { references: Reference[] }) {
  const { t } = useTranslation()
  const base = 'research.articleCheck.crossref'
  const [checks, setChecks] = useState<ReferenceCheck[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  const run = async () => {
    const current = new AbortController()
    controller.current = current
    setChecks([])
    setIsRunning(true)
    try {
      await checkReferenceList(references, setChecks, current.signal)
    } catch {
      // Stopped by the reader: what was checked so far stays on the page.
    } finally {
      if (controller.current === current) setIsRunning(false)
    }
  }

  const shown = [...checks].sort((a, b) => REFERENCE_STATUSES.indexOf(a.status) - REFERENCE_STATUSES.indexOf(b.status))
  const percent = references.length ? Math.round((checks.length / references.length) * 100) : 0

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <BookMarked className="h-5 w-5 text-primary" />
        {t(`${base}.title`)}
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t(`${base}.text`)}</p>

      {references.length === 0 ? (
        <p className="mt-4 text-sm">{t(`${base}.empty`)}</p>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {isRunning ? (
            <Button type="button" variant="outline" onClick={() => controller.current?.abort()}>
              {t(`${base}.stop`)}
            </Button>
          ) : (
            <Button type="button" onClick={() => void run()}>
              {t(checks.length ? `${base}.again` : `${base}.start`, { count: references.length })}
            </Button>
          )}
          {(isRunning || checks.length > 0) && (
            <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
              {t(`${base}.progress`, { done: checks.length, total: references.length })}
            </p>
          )}
        </div>
      )}

      {isRunning && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
      )}

      {checks.length > 0 && (
        <>
          <div className="mt-5 flex flex-wrap gap-2">
            {REFERENCE_STATUSES.map((status) => {
              const count = checks.filter((check) => check.status === status).length
              return count ? (
                <span key={status} className={cn('rounded-full px-3 py-1 text-xs font-medium', STATUS_COLOR[status])}>
                  {t(`${base}.statuses.${status}`)}: {count}
                </span>
              ) : null
            })}
          </div>
          <ul className="mt-4 max-h-[32rem] divide-y overflow-y-auto rounded-xl border">
            {shown.map(({ reference, status, foundTitle, foundDoi }, index) => (
              <li key={`${index}-${reference.raw}`} className="px-4 py-3 text-sm">
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', STATUS_COLOR[status])}>
                  {t(`${base}.statuses.${status}`)}
                </span>
                <p className="mt-1.5 break-words">{reference.raw}</p>
                {status !== 'ok' && (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {t(`${base}.advice.${status}`, { title: foundTitle ?? '' })}
                  </p>
                )}
                {foundDoi && (
                  <p className="mt-1 break-words text-xs text-muted-foreground">
                    {t(`${base}.addDoi`)}{' '}
                    <a
                      href={`https://doi.org/${foundDoi}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      {foundDoi}
                    </a>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
