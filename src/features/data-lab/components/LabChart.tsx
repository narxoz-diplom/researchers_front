import { useEffect, useRef, useState } from 'react'
import type { LabChartData } from '../types'
import { LAB, useLabText } from '../useLabText'

// Plotly's own «Share chart» button would send the user's data to Plotly Cloud, so it is off.
const CONFIG = {
  responsive: true,
  displaylogo: false,
  showSendToCloud: false,
  plotlyServerURL: '',
  modeBarButtonsToRemove: ['sendChartToCloud', 'sendDataToCloud'],
}

/** Pictures come from the calculation server; interactive charts need Plotly, loaded only then. */
export function LabChart({ chart }: { chart: LabChartData }) {
  if (chart.plotly) return <PlotlyChart title={chart.title} source={chart.plotly} />
  return (
    <figure className="overflow-hidden rounded-xl border bg-white p-2">
      <img
        src={`data:image/png;base64,${chart.png}`}
        alt={chart.title}
        loading="lazy"
        className="mx-auto h-auto max-w-full"
      />
      <figcaption className="px-2 pb-1 pt-2 text-center text-xs text-slate-600">{chart.title}</figcaption>
    </figure>
  )
}

function PlotlyChart({ title, source }: { title: string; source: string }) {
  const { t } = useLabText()
  const box = useRef<HTMLDivElement>(null)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    const element = box.current
    if (!element) return
    let isGone = false
    let cleanUp = () => {}
    void (async () => {
      try {
        const { default: Plotly } = await import('plotly.js-cartesian-dist-min')
        const { data, layout } = JSON.parse(source) as { data: unknown[]; layout: object }
        if (isGone) return
        await Plotly.newPlot(element, data, { ...layout, autosize: true }, CONFIG)
        cleanUp = () => Plotly.purge(element)
        if (isGone) cleanUp()
      } catch {
        if (!isGone) setHasFailed(true)
      }
    })()
    return () => {
      isGone = true
      cleanUp()
    }
  }, [source])

  return (
    <figure className="overflow-hidden rounded-xl border bg-white p-2">
      {hasFailed ? (
        <p className="p-6 text-center text-sm text-slate-600">{t(`${LAB}.result.chartFailed`)}</p>
      ) : (
        <div ref={box} role="img" aria-label={title} className="h-96 w-full" />
      )}
      <figcaption className="px-2 pb-1 pt-2 text-center text-xs text-slate-600">{title}</figcaption>
    </figure>
  )
}
