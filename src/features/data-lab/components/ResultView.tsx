import { useState, type ReactNode } from 'react'
import { CheckCircle2, CircleAlert, Copy, Info, Loader2, Sparkles, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AnalysisDetail, LabResult, LabStatus } from '../types'
import { LAB, useLabText } from '../useLabText'
import { LabChart } from './LabChart'

const BASE = `${LAB}.result`

interface Props {
  analysis: AnalysisDetail
  result: LabResult
  status: LabStatus
  isInterpreting: boolean
  onInterpret: () => void
}

/** Statistics, tables, charts, interpretation and advice. All numbers come from the calculation server. */
export function ResultView({ analysis, result, status, isInterpreting, onInterpret }: Props) {
  const { t } = useLabText()
  const { interpretation } = analysis
  const advice = [...result.recommendations, ...(interpretation?.next ?? [])]
  // Cleaning has nothing to explain.
  const canInterpret = analysis.kind !== 'transform' && !result.failed

  return (
    <article className="flex flex-col gap-7">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-semibold">{result.title}</h3>
          {analysis.isDemo && (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
              {t(`${BASE}.demo`)}
            </span>
          )}
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {analysis.fileName}
          {result.n !== null && ` · n = ${result.n}`}
          {result.method.name && ` · ${result.method.name}`}
        </p>
        {result.method.why && (
          <p className="mt-3 text-sm leading-relaxed">
            <span className="font-medium">{t(`${BASE}.why`)}</span> {result.method.why}
          </p>
        )}
      </header>

      {result.failed && (
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-xs">
          {result.failed}
        </pre>
      )}
      {result.output && (
        <Part title={t(`${BASE}.output`)}>
          <pre className="max-h-96 overflow-auto rounded-xl border bg-muted/30 p-4 text-xs">{result.output}</pre>
        </Part>
      )}
      {result.summary.length > 0 && (
        <Part title={t(`${BASE}.summary`)}>
          <ul className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed">
            {result.summary.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </Part>
      )}
      {result.checks.length > 0 && (
        <Part title={t(`${BASE}.checks`)}>
          <ul className="flex flex-col gap-2 text-sm leading-relaxed">
            {result.checks.map((check, index) => (
              <li key={index} className="flex gap-2.5">
                <CheckIcon status={check.status} />
                <span>
                  <span className="font-medium">{check.name}.</span> {check.text}
                </span>
              </li>
            ))}
          </ul>
        </Part>
      )}
      {result.tables.length > 0 && (
        <Part title={t(`${BASE}.tables`)}>
          {result.tables.map((table, index) => (
            <div key={index}>
              <p className="text-sm">
                <span className="font-semibold">{t(`${BASE}.table`, { number: index + 1 })}</span>{' '}
                <em>{table.title}</em>
              </p>
              <div className="mt-2 overflow-x-auto border-y-2 border-foreground/70">
                <table className="w-full text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-foreground/40">
                      {table.columns.map((column, i) => (
                        <th key={i} className={cn('px-3 py-2 font-medium', i ? 'text-right' : 'text-left')}>
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, i) => (
                      <tr key={i} className="hover:bg-muted/40">
                        {row.map((cell, j) => (
                          <td
                            key={j}
                            className={cn(
                              'px-3 py-1.5',
                              // Quotes and descriptions are read, numbers are compared.
                              j && cell.length < 30 ? 'whitespace-nowrap text-right' : 'min-w-32 text-left',
                            )}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {table.note && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{table.note}</p>}
            </div>
          ))}
        </Part>
      )}
      {result.charts.length > 0 && (
        <Part title={t(`${BASE}.charts`)}>
          <div className="grid gap-4">
            {result.charts.map((chart, index) => (
              <LabChart key={index} chart={chart} />
            ))}
          </div>
        </Part>
      )}

      {canInterpret && (
        <Part title={t(`${BASE}.interpretation`)}>
          {interpretation && (
            <>
              <div className="flex flex-col gap-3 text-sm leading-relaxed">
                {interpretation.paragraphs.map((text, index) => (
                  <p key={index}>{text}</p>
                ))}
              </div>
              <CopyButton text={interpretation.paragraphs.join('\n\n')} />
              <p className="text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.aiNote`)}</p>
            </>
          )}
          {!interpretation && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t(`${BASE}.${status.isPro ? 'interpretPro' : 'interpretFree'}`)}
            </p>
          )}
          {status.aiAvailable ? (
            <Button
              type="button"
              variant={interpretation ? 'outline' : 'default'}
              className="w-fit"
              size="lg"
              disabled={isInterpreting}
              onClick={onInterpret}
            >
              {isInterpreting ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {t(`${BASE}.${isInterpreting ? 'interpreting' : interpretation ? 'interpretAgain' : 'interpret'}`)}
            </Button>
          ) : (
            <p className="text-sm">{t(`${LAB}.errors.AI_SERVICE_UNAVAILABLE`)}</p>
          )}
        </Part>
      )}
      {advice.length > 0 && (
        <Part title={t(`${BASE}.recommendations`)}>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
            {advice.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </Part>
      )}
      <CodeView code={result.code} />
    </article>
  )
}

function CheckIcon({ status }: { status: 'ok' | 'warn' | 'fail' | 'info' }) {
  const className = 'mt-0.5 h-4 w-4 shrink-0'
  if (status === 'ok') return <CheckCircle2 className={cn(className, 'text-emerald-600')} />
  if (status === 'warn') return <TriangleAlert className={cn(className, 'text-amber-600')} />
  if (status === 'fail') return <CircleAlert className={cn(className, 'text-destructive')} />
  return <Info className={cn(className, 'text-primary')} />
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h4 className="font-semibold">{title}</h4>
      {children}
    </section>
  )
}

const LANGUAGES = [
  ['python', 'Python'],
  ['r', 'R'],
  ['spss', 'SPSS syntax'],
] as const

/** The same calculation for the user's own Python, R or SPSS. */
function CodeView({ code }: { code: LabResult['code'] }) {
  const { t } = useLabText()
  const languages = LANGUAGES.filter(([name]) => code[name])
  const [chosen, setChosen] = useState<string | null>(null)
  const name = languages.find(([item]) => item === chosen)?.[0] ?? languages[0]?.[0]
  if (!name) return null

  return (
    <details className="rounded-xl border">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium">{t(`${BASE}.code`)}</summary>
      <div className="flex flex-col gap-3 border-t p-4">
        <div className="flex flex-wrap items-center gap-2">
          {languages.map(([item, label]) => (
            <Button
              key={item}
              type="button"
              variant={item === name ? 'secondary' : 'ghost'}
              aria-pressed={item === name}
              onClick={() => setChosen(item)}
            >
              {label}
            </Button>
          ))}
          <CopyButton text={code[name]} />
        </div>
        <pre className="overflow-x-auto rounded-lg bg-muted/40 p-3 text-xs">{code[name]}</pre>
        {name === 'spss' && <p className="text-xs text-muted-foreground">{t(`${BASE}.spssNote`)}</p>}
      </div>
    </details>
  )
}

function CopyButton({ text }: { text: string }) {
  const { t } = useLabText()
  return (
    <Button
      type="button"
      variant="ghost"
      className="w-fit"
      onClick={() =>
        void navigator.clipboard.writeText(text).then(
          () => toast.success(t(`${BASE}.copied`)),
          () => toast.error(t(`${BASE}.copyFailed`)),
        )
      }
    >
      <Copy />
      {t(`${BASE}.copy`)}
    </Button>
  )
}
