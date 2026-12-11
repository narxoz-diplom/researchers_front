import type { ChartPoint } from '../chart-utils'
import { formatCount } from '../chart-utils'

interface Props {
  point: ChartPoint
  valueLabel: string
  /** Pixel x of the mark's centre inside the chart box. */
  x: number
  width: number
  language: string
}

/** Value first, label second; flips to the left near the right edge so it never overflows. */
export function ChartTooltip({ point, valueLabel, x, width, language }: Props) {
  const alignRight = x > width * 0.6
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md"
      style={alignRight ? { right: Math.max(0, width - x + 8) } : { left: x + 8 }}
    >
      <p className="font-medium text-muted-foreground">{point.title}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <span className="h-0.5 w-3 rounded-full bg-primary" aria-hidden />
        <span className="text-sm font-semibold tabular-nums text-foreground">
          {formatCount(point.value, language)}
        </span>
        <span className="text-muted-foreground">{valueLabel}</span>
      </div>
      {point.details?.map((row) => (
        <div key={row.label} className="mt-1 flex items-center gap-2 pl-5">
          <span className="font-semibold tabular-nums text-foreground">{formatCount(row.value, language)}</span>
          <span className="text-muted-foreground">{row.label}</span>
        </div>
      ))}
    </div>
  )
}
