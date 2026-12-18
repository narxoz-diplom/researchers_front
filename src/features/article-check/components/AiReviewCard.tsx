import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { extractApiError } from '@/shared/api/axios'
import { ARTICLE_REVIEW_MAX_CHARS, ARTICLE_REVIEW_MIN_CHARS, articleReviewApi, articleReviewKeys } from '../api'
import type { ArticleReview, ArticleType, IssueSeverity } from '../types'

const BASE = 'research.articleCheck.ai'

const VERDICT_STYLE: Record<ArticleReview['verdict'], string> = {
  ready: 'border-emerald-500/30 bg-emerald-500/10',
  minor_revision: 'border-emerald-500/30 bg-emerald-500/10',
  major_revision: 'border-amber-500/30 bg-amber-500/10',
  not_ready: 'border-destructive/30 bg-destructive/10',
}

const SEVERITY_STYLE: Record<IssueSeverity, string> = {
  critical: 'bg-destructive/10 text-destructive',
  major: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  minor: 'bg-muted text-muted-foreground',
}

/** A reviewer's reading of the content by AI. Signed-in users only: every review costs money. */
export function AiReviewCard({ text, articleType, path }: { text: string; articleType: ArticleType; path: string }) {
  const { t, i18n } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const queryClient = useQueryClient()
  const [journal, setJournal] = useState('')
  const [consent, setConsent] = useState(false)

  const statusKey = articleReviewKeys.status(user?.id ?? '')
  const { data: status, isError: statusFailed } = useQuery({
    queryKey: statusKey,
    queryFn: articleReviewApi.status,
    enabled: Boolean(user),
    retry: 1,
  })
  const review = useMutation({
    mutationFn: () =>
      articleReviewApi.review({
        text: text.slice(0, ARTICLE_REVIEW_MAX_CHARS),
        articleType,
        language: i18n.language === 'ru' ? 'ru' : 'kk',
        journal: journal.trim() || undefined,
        consent: true,
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: statusKey }),
  })

  const errorCode = review.error ? extractApiError(review.error)?.message : undefined
  const tooShort = text.length < ARTICLE_REVIEW_MIN_CHARS

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <Sparkles className="h-5 w-5 text-primary" />
        {t(`${BASE}.title`)}
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t(`${BASE}.text`)}</p>

      {!user ? (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link to="/auth/login" state={{ from: { pathname: path } }} className={cn(buttonVariants(), 'shrink-0')}>
            {t(`${BASE}.login`)}
          </Link>
          <p className="text-sm text-muted-foreground">{t(`${BASE}.loginHint`)}</p>
        </div>
      ) : statusFailed || status?.available === false ? (
        <p className="mt-5 rounded-xl border bg-muted/40 px-4 py-3 text-sm">{t(`${BASE}.unavailable`)}</p>
      ) : (
        status && (
          <div className="mt-5 flex flex-col gap-4">
            <div className="max-w-md">
              <label htmlFor="review-journal" className="text-sm font-medium">
                {t(`${BASE}.journal`)}
              </label>
              <Input
                id="review-journal"
                value={journal}
                maxLength={200}
                onChange={(event) => setJournal(event.target.value)}
                placeholder={t(`${BASE}.journalPlaceholder`)}
                className="mt-1.5 h-10"
              />
            </div>
            <label className="flex max-w-3xl cursor-pointer items-start gap-3 text-sm leading-relaxed">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-primary"
              />
              {t(`${BASE}.consent`)}
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                disabled={!consent || review.isPending || status.remaining === 0 || tooShort}
                onClick={() => review.mutate()}
                className="gap-2"
              >
                {review.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {t(review.isPending ? `${BASE}.running` : `${BASE}.start`)}
              </Button>
              <p className="text-sm text-muted-foreground">
                {t(`${BASE}.remaining`, { remaining: status.remaining, limit: status.limit })}
              </p>
            </div>
            {tooShort && <p className="text-sm text-muted-foreground">{t(`${BASE}.tooShort`)}</p>}
            {text.length > ARTICLE_REVIEW_MAX_CHARS && (
              <p className="text-sm text-muted-foreground">{t(`${BASE}.truncated`)}</p>
            )}
            {review.isError && (
              <p role="alert" className="text-sm text-destructive">
                {t(errorCode === 'ARTICLE_REVIEW_LIMIT_EXCEEDED' ? `${BASE}.limitReached` : `${BASE}.error`)}
              </p>
            )}
          </div>
        )
      )}

      {review.data && !review.isPending && <ReviewResult review={review.data} />}
    </section>
  )
}

function ReviewResult({ review }: { review: ArticleReview }) {
  const { t } = useTranslation()
  return (
    <div className="mt-8 flex flex-col gap-6 border-t pt-6" aria-live="polite">
      <div className={cn('rounded-2xl border p-5', VERDICT_STYLE[review.verdict])}>
        <p className="text-lg font-semibold">{t(`${BASE}.verdicts.${review.verdict}`)}</p>
        <p className="mt-2 text-sm leading-relaxed">{review.summary}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {review.criteria.map(({ criterion, score, comment }) => (
          <div key={criterion} className="rounded-xl border p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold">{t(`${BASE}.criteria.${criterion}`)}</p>
              <p className="text-sm font-bold tabular-nums">{score}/5</p>
            </div>
            <div className="mt-2 flex gap-1" aria-hidden>
              {[1, 2, 3, 4, 5].map((step) => (
                <span
                  key={step}
                  className={cn('h-1.5 flex-1 rounded-full', step <= score ? 'bg-primary' : 'bg-muted')}
                />
              ))}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{comment}</p>
          </div>
        ))}
      </div>

      {review.issues.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold">{t(`${BASE}.issuesTitle`)}</h3>
          <ol className="mt-3 divide-y rounded-2xl border">
            {review.issues.map((issue, index) => (
              <li key={index} className="px-4 py-4 text-sm sm:px-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', SEVERITY_STYLE[issue.severity])}>
                    {t(`${BASE}.severity.${issue.severity}`)}
                  </span>
                  {issue.section && <span className="text-xs text-muted-foreground">{issue.section}</span>}
                </div>
                <p className="mt-2 font-medium leading-relaxed">{issue.problem}</p>
                {issue.quote && (
                  <blockquote className="mt-2 border-l-2 pl-3 text-muted-foreground">«{issue.quote}»</blockquote>
                )}
                {issue.fix && (
                  <p className="mt-2 leading-relaxed">
                    <span className="font-medium text-primary">{t(`${BASE}.fix`)}</span> {issue.fix}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {review.strengths.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold">{t(`${BASE}.strengthsTitle`)}</h3>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {review.strengths.map((strength) => (
              <li key={strength} className="flex gap-2 leading-relaxed">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                {strength}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.disclaimer`)}</p>
    </div>
  )
}
