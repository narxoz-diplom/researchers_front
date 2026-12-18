import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, CheckCircle2, ChevronDown, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CHECK_GROUPS, type CheckResult, type CheckStatus } from '../types'

const STATUS_STYLE: Record<CheckStatus, { icon: typeof XCircle; text: string; badge: string }> = {
  fail: { icon: XCircle, text: 'text-destructive', badge: 'border-destructive/30 bg-destructive/10' },
  warn: {
    icon: AlertTriangle,
    text: 'text-amber-600 dark:text-amber-400',
    badge: 'border-amber-500/30 bg-amber-500/10',
  },
  pass: {
    icon: CheckCircle2,
    text: 'text-emerald-600 dark:text-emerald-400',
    badge: 'border-emerald-500/30 bg-emerald-500/10',
  },
}
const ORDER: CheckStatus[] = ['fail', 'warn', 'pass']

/** Outcome of the rule checks: what to fix on top, what is fine folded away. */
export function CheckReport({ checks }: { checks: CheckResult[] }) {
  const { t } = useTranslation()
  const base = 'research.articleCheck'
  const passed = checks.filter((check) => check.status === 'pass')

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {ORDER.map((status) => {
          const { icon: Icon, text, badge } = STATUS_STYLE[status]
          return (
            <div key={status} className={cn('rounded-2xl border p-3 sm:p-5', badge)}>
              <Icon className={cn('h-5 w-5', text)} />
              <p className="mt-2 text-2xl font-bold tabular-nums sm:text-3xl">
                {checks.filter((check) => check.status === status).length}
              </p>
              <p className="text-xs leading-snug text-muted-foreground sm:text-sm">{t(`${base}.status.${status}`)}</p>
            </div>
          )
        })}
      </div>

      {CHECK_GROUPS.map((group) => {
        const issues = checks
          .filter((check) => check.group === group && check.status !== 'pass')
          .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
        if (issues.length === 0) return null
        return (
          <section key={group}>
            <h3 className="text-lg font-semibold">{t(`${base}.groups.${group}`)}</h3>
            <ul className="mt-3 divide-y rounded-2xl border bg-card">
              {issues.map((check) => (
                <CheckItem key={check.id} check={check} />
              ))}
            </ul>
          </section>
        )
      })}

      {passed.length > 0 && (
        <details className="group rounded-2xl border bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
            {t(`${base}.passedTitle`, { count: passed.length })}
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="divide-y border-t">
            {passed.map((check) => (
              <CheckItem key={check.id} check={check} />
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function CheckItem({ check }: { check: CheckResult }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { icon: Icon, text } = STATUS_STYLE[check.status]
  const key = `research.articleCheck.checks.${check.id}`
  return (
    <li className="flex gap-3 px-4 py-4 sm:px-5">
      <Icon
        className={cn('mt-0.5 h-5 w-5 shrink-0', text)}
        aria-label={t(`research.articleCheck.status.${check.status}`)}
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{t(`${key}.title`)}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{t(`${key}.${check.note}`, check.values)}</p>
        {check.status !== 'pass' && <p className="mt-2 text-sm leading-relaxed">{t(`${key}.fix`, check.values)}</p>}
        {check.details && (
          <>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              className="mt-2 text-sm font-medium text-primary hover:underline"
            >
              {t(open ? 'research.articleCheck.hideDetails' : 'research.articleCheck.showDetails')}
            </button>
            {open && (
              <ul className="mt-2 flex flex-col gap-1.5 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                {check.details.map((detail, index) => (
                  <li key={index} className="break-words">
                    {detail}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </li>
  )
}
