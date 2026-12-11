import { useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { formatCount, formatTick, labelEvery, niceScale, useElementWidth, type ChartPoint } from '../chart-utils'
import { ChartTooltip } from './ChartTooltip'

const HEIGHT = 220
const PAD = { top: 16, right: 48, bottom: 26, left: 40 }

interface Props {
  points: ChartPoint[]
  valueLabel: string
  ariaLabel: string
}

/** One 2px line over a light wash, its last value named at the end; a crosshair finds the day. */
export function LineChart({ points, valueLabel, ariaLabel }: Props) {
  const { i18n } = useTranslation()
  const [boxRef, width] = useElementWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const plotW = Math.max(0, width - PAD.left - PAD.right)
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const { top, ticks } = niceScale(Math.max(0, ...points.map((p) => p.value)))
  const step = points.length > 1 ? plotW / (points.length - 1) : 0
  const x = (i: number) => PAD.left + (points.length > 1 ? step * i : plotW / 2)
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH
  const showLabel = labelEvery(points.length, Math.max(2, Math.floor(plotW / 72)))

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.value)}`).join(' ')
  const base = PAD.top + plotH
  const area = points.length ? `${line} L${x(points.length - 1)},${base} L${x(0)},${base} Z` : ''
  const last = points.length - 1

  function onMove(event: PointerEvent<SVGRectElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const i = step > 0 ? Math.round((event.clientX - rect.left) / step) : 0
    setActive(Math.min(last, Math.max(0, i)))
  }

  return (
    <div ref={boxRef} className="relative w-full" onPointerLeave={() => setActive(null)}>
      {width > 0 && points.length > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label={ariaLabel} className="block overflow-visible">
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeWidth={1} />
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
          {points.map(
            (point, i) =>
              showLabel(i) && (
                <text key={point.key} x={x(i)} y={HEIGHT - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                  {point.axisLabel}
                </text>
              ),
          )}

          <path d={area} className="fill-primary" opacity={0.1} />
          <path d={line} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {active !== null && (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={base} className="stroke-muted-foreground/50" strokeWidth={1} />
          )}
          {[active ?? last].map((i) => (
            <circle key={i} cx={x(i)} cy={y(points[i].value)} r={4} className="fill-primary stroke-card" strokeWidth={2} />
          ))}
          <text
            x={x(last) + 8}
            y={y(points[last].value)}
            dy="0.32em"
            className="fill-foreground text-xs font-semibold tabular-nums"
          >
            {formatCount(points[last].value, i18n.language)}
          </text>

          <rect
            x={PAD.left - step / 2}
            y={PAD.top}
            width={plotW + step}
            height={plotH}
            fill="transparent"
            tabIndex={0}
            aria-label={ariaLabel}
            className="outline-none"
            onPointerMove={onMove}
            onFocus={() => setActive(last)}
            onBlur={() => setActive(null)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? last) - 1))
              if (event.key === 'ArrowRight') setActive((a) => Math.min(last, (a ?? last) + 1))
            }}
          />
        </svg>
      )}
      {active !== null && points[active] && (
        <ChartTooltip point={points[active]} valueLabel={valueLabel} x={x(active)} width={width} language={i18n.language} />
      )}
    </div>
  )
}
