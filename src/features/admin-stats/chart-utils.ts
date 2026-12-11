import { useLayoutEffect, useRef, useState } from 'react'

/** One mark on a chart: an axis label, a tooltip title, the plotted value and extra rows. */
export interface ChartPoint {
  key: string
  axisLabel: string
  title: string
  value: number
  details?: { label: string; value: number }[]
}

export type Granularity = 'day' | 'week' | 'month'

/** Days fit as bars up to a month; a quarter reads better by week, a year by month. */
export function granularityFor(periodDays: number): Granularity {
  if (periodDays <= 30) return 'day'
  if (periodDays <= 90) return 'week'
  return 'month'
}

export interface Bucket<T> {
  start: string
  end: string
  items: T[]
}

/**
 * Groups daily rows (oldest first) into buckets. Weeks are counted back from the
 * last day so the newest bucket always ends today; months follow the calendar.
 */
export function bucketize<T extends { date: string }>(rows: T[], granularity: Granularity): Bucket<T>[] {
  if (granularity === 'day') {
    return rows.map((row) => ({ start: row.date, end: row.date, items: [row] }))
  }
  if (granularity === 'week') {
    const buckets: Bucket<T>[] = []
    for (let end = rows.length; end > 0; end -= 7) {
      const items = rows.slice(Math.max(0, end - 7), end)
      buckets.unshift({ start: items[0].date, end: items[items.length - 1].date, items })
    }
    return buckets
  }
  const byMonth = new Map<string, T[]>()
  for (const row of rows) {
    const month = row.date.slice(0, 7)
    byMonth.set(month, [...(byMonth.get(month) ?? []), row])
  }
  return [...byMonth.values()].map((items) => ({
    start: items[0].date,
    end: items[items.length - 1].date,
    items,
  }))
}

/** A clean axis: the top tick and step are 1, 2 or 5 × 10ⁿ, never fractional (these are counts). */
export function niceScale(max: number, tickCount = 4): { top: number; ticks: number[] } {
  if (max <= 0) return { top: tickCount, ticks: Array.from({ length: tickCount + 1 }, (_, i) => i) }
  const raw = max / tickCount
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, ([1, 2, 5, 10].find((m) => m * magnitude >= raw) ?? 10) * magnitude)
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = 0; v <= top; v += step) ticks.push(v)
  return { top, ticks }
}

/** Compact tick text: 1 200 stays full under ten thousand, then 12K. */
export function formatTick(value: number, language: string): string {
  return new Intl.NumberFormat(language === 'kk' ? 'kk-KZ' : 'ru-RU', {
    notation: value >= 10_000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatCount(value: number, language: string): string {
  return new Intl.NumberFormat(language === 'kk' ? 'kk-KZ' : 'ru-RU').format(value)
}

/** Keeps at most `max` evenly spaced axis labels, always including the last one. */
export function labelEvery(count: number, max: number): (index: number) => boolean {
  const every = Math.max(1, Math.ceil(count / max))
  return (index) => (count - 1 - index) % every === 0
}

/** Width of an element, kept current as the layout changes. */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}
