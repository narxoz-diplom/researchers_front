import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCount } from '../chart-utils'

interface Props {
  label: string
  value: number
  icon: ReactNode
  hint?: string
  /** The same measure in the period before; shows a signed change. Growth is good here. */
  previous?: number
}

export function StatTile({ label, value, icon, hint, previous }: Props) {
  const { t, i18n } = useTranslation()
  const change = previous === undefined ? null : value - previous
  const DeltaIcon = change === null || change === 0 ? ArrowRight : change > 0 ? ArrowUpRight : ArrowDownRight

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{label}</span>
        <span className="text-primary">{icon}</span>
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{formatCount(value, i18n.language)}</p>
      {change !== null && (
        <p
          className={cn(
            'mt-1.5 flex items-center gap-1 text-xs',
            change > 0 && 'text-emerald-700 dark:text-emerald-400',
            change < 0 && 'text-rose-700 dark:text-rose-400',
            change === 0 && 'text-muted-foreground',
          )}
        >
          <DeltaIcon className="h-3.5 w-3.5" />
          <span className="font-semibold tabular-nums">
            {change > 0 ? '+' : ''}
            {formatCount(change, i18n.language)}
          </span>
          <span className="text-muted-foreground">
            {t('admin.dashboard.vsPrevious', { value: formatCount(previous ?? 0, i18n.language) })}
          </span>
        </p>
      )}
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
