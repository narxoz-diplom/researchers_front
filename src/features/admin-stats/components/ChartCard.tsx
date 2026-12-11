import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BarChart3, Table2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatCount, type ChartPoint } from '../chart-utils'

interface Props {
  title: string
  subtitle?: string
  /** Rows for the table view: every value the chart shows stays reachable without hovering. */
  points: ChartPoint[]
  valueLabel: string
  children: ReactNode
}

/** A chart with its title and a switch to a plain table of the same numbers. */
export function ChartCard({ title, subtitle, points, valueLabel, children }: Props) {
  const { t, i18n } = useTranslation()
  const [asTable, setAsTable] = useState(false)
  const detailLabels = points[0]?.details?.map((d) => d.label) ?? []

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 gap-1.5 text-muted-foreground"
          onClick={() => setAsTable((v) => !v)}
        >
          {asTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
          {asTable ? t('admin.dashboard.showChart') : t('admin.dashboard.showTable')}
        </Button>
      </div>

      {asTable ? (
        <div className="max-h-64 overflow-y-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted/80 text-left text-xs text-muted-foreground backdrop-blur">
              <tr>
                <th className="px-3 py-2 font-medium">{t('admin.dashboard.periodColumn')}</th>
                <th className="px-3 py-2 text-right font-medium">{valueLabel}</th>
                {detailLabels.map((label) => (
                  <th key={label} className="px-3 py-2 text-right font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((point) => (
                <tr key={point.key} className="border-t">
                  <td className="px-3 py-1.5">{point.title}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatCount(point.value, i18n.language)}</td>
                  {point.details?.map((d) => (
                    <td key={d.label} className="px-3 py-1.5 text-right tabular-nums">
                      {formatCount(d.value, i18n.language)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  )
}
