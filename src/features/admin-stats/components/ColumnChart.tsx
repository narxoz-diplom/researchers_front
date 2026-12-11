import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatTick, labelEvery, niceScale, useElementWidth, type ChartPoint } from '../chart-utils'
import { ChartTooltip } from './ChartTooltip'

const HEIGHT = 220
const PAD = { top: 12, right: 8, bottom: 26, left: 40 }
const MAX_BAR = 24
const RADIUS = 4

interface Props {
  points: ChartPoint[]
  /** Unit shown after the value in the tooltip («тіркелу», «қаралым»). */
  valueLabel: string
  ariaLabel: string
}

/** One series of columns from a shared baseline; each column is its own hover/focus target. */
export function ColumnChart({ points, valueLabel, ariaLabel }: Props) {
  const { i18n } = useTranslation()
  const [boxRef, width] = useElementWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const plotW = Math.max(0, width - PAD.left - PAD.right)
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const { top, ticks } = niceScale(Math.max(0, ...points.map((p) => p.value)))
  const band = points.length ? plotW / points.length : 0
  // Leave air in every slot, and at least the 2px surface gap between neighbours.
  const barW = Math.max(2, Math.min(MAX_BAR, band * 0.7, band - 2))
  const showLabel = labelEvery(points.length, Math.max(2, Math.floor(plotW / 64)))
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH

  return (
    <div ref={boxRef} className="relative w-full" onPointerLeave={() => setActive(null)}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label={ariaLabel} className="block overflow-visible">
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-border"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={y(tick)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {formatTick(tick, i18n.language)}
              </text>
            </g>
          ))}

          {points.map((point, i) => {
            const cx = PAD.left + band * i + band / 2
            const h = (point.value / top) * plotH
            const x0 = cx - barW / 2
            const base = PAD.top + plotH
            const r = Math.min(RADIUS, barW / 2, h)
            return (
              <g key={point.key}>
                {h > 0 && (
                  // Rounded data end, square at the baseline.
                  <path
                    d={`M${x0},${base} V${base - h + r} Q${x0},${base - h} ${x0 + r},${base - h} H${x0 + barW - r} Q${x0 + barW},${base - h} ${x0 + barW},${base - h + r} V${base} Z`}
                    className="fill-primary transition-opacity"
                    opacity={active === null || active === i ? 1 : 0.55}
                  />
                )}
                {showLabel(i) && (
                  <text
                    x={cx}
                    y={HEIGHT - 8}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {point.axisLabel}
                  </text>
                )}
                {/* Hit target: the whole slot, taller than the bar. */}
                <rect
                  x={PAD.left + band * i}
                  y={PAD.top}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${point.title}: ${point.value}`}
                  className="cursor-default outline-none"
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                />
              </g>
            )
          })}

          <line
            x1={PAD.left}
            x2={width - PAD.right}
            y1={PAD.top + plotH}
            y2={PAD.top + plotH}
            className="stroke-muted-foreground/40"
            strokeWidth={1}
          />
        </svg>
      )}
      {active !== null && points[active] && (
        <ChartTooltip
          point={points[active]}
          valueLabel={valueLabel}
          x={PAD.left + band * active + band / 2}
          width={width}
          language={i18n.language}
        />
      )}
    </div>
  )
}
