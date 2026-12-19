import { useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Crown, FileDown, Loader2, Trash2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { dataLabApi, dataLabKeys } from '../api'
import type { AnalysisSummary, LabStatus, Study } from '../types'
import { LAB, saveBlob, useLabText } from '../useLabText'
import { ResultView } from './ResultView'

const BASE = `${LAB}.result`
const TIME = new Intl.DateTimeFormat('ru', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

interface Props {
  study: Study
  status: LabStatus
  userId: string
  openId: string | null
  proOffer: ReactNode
  onOpen: (id: string | null) => void
}

/** All analyses of the study, newest first, and the one that is open. */
export function ResultsPanel({ study, status, userId, openId, proOffer, onOpen }: Props) {
  const { t, lang, reason, errorText } = useLabText()
  const queryClient = useQueryClient()
  const open = study.analyses.find(({ id }) => id === openId) ?? study.analyses[0]
  const done = study.analyses.filter((item) => item.status === 'DONE')
  const { data, error } = useQuery({
    queryKey: dataLabKeys.analysis(userId, open?.id ?? ''),
    queryFn: async () => {
      const analysis = await dataLabApi.analysis(open?.id ?? '')
      if (analysis.status !== 'RUNNING' && open?.status === 'RUNNING') {
        // Limits, the list and, after cleaning, the files have changed.
        void queryClient.invalidateQueries({ queryKey: dataLabKeys.study(userId, study.id) })
        void queryClient.invalidateQueries({ queryKey: dataLabKeys.status(userId) })
      }
      return analysis
    },
    enabled: !!open,
    refetchInterval: ({ state }) => (state.data?.status === 'RUNNING' ? 1500 : false),
  })
  const remove = useMutation({
    mutationFn: dataLabApi.removeAnalysis,
    onSuccess: () => onOpen(null),
    onError: (caught) => toast.error(errorText(caught)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: dataLabKeys.study(userId, study.id) }),
  })
  const interpret = useMutation({
    mutationFn: (id: string) => dataLabApi.interpret(id, lang),
    onSuccess: (_, id) => queryClient.invalidateQueries({ queryKey: dataLabKeys.analysis(userId, id) }),
    onError: (caught) => toast.error(errorText(caught)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: dataLabKeys.status(userId) }),
  })

  return (
    <section className="scroll-mt-24 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t(`${BASE}.title`)}</h2>
        {done.length > 0 && <ReportButton study={study} analyses={done} isPro={status.isPro} proOffer={proOffer} />}
      </div>

      {!open && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(`${BASE}.empty`)}</p>}
      {study.analyses.length > 1 && (
        <ul className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {study.analyses.map((item) => (
            <li key={item.id} className="shrink-0">
              <button
                type="button"
                aria-pressed={item.id === open?.id}
                onClick={() => onOpen(item.id)}
                className={cn(
                  'flex max-w-60 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors',
                  item.id === open?.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50',
                )}
              >
                <StatusIcon status={item.status} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{titleOf(item, t)}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {TIME.format(new Date(item.createdAt))} · {item.fileName}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <div className="mt-5 border-t pt-5">
          {error && <p className="text-sm text-destructive">{errorText(error)}</p>}
          {!data && !error && <Skeleton className="h-64 rounded-xl" />}
          {data?.status === 'RUNNING' && (
            <div role="status" className="flex items-center gap-3 text-sm">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              {t(`${BASE}.running`)}
            </div>
          )}
          {data?.status === 'FAILED' && (
            <p className="flex gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span>
                <span className="font-medium">{titleOf(data, t)}.</span> {reason(data.error)}
              </span>
            </p>
          )}
          {data?.status === 'DONE' && data.result && (
            <ResultView
              analysis={data}
              result={data.result}
              status={status}
              isInterpreting={interpret.isPending && interpret.variables === data.id}
              onInterpret={() => interpret.mutate(data.id)}
            />
          )}
          {data && data.status !== 'RUNNING' && (
            <Button
              type="button"
              variant="ghost"
              className="mt-4 text-muted-foreground"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(t(`${BASE}.removeConfirm`))) remove.mutate(data.id)
              }}
            >
              <Trash2 />
              {t(`${BASE}.remove`)}
            </Button>
          )}
        </div>
      )}
    </section>
  )
}

const titleOf = (item: AnalysisSummary, t: (key: string) => string) =>
  item.title || t(`${LAB}.kinds.${item.kind}.title`)

function StatusIcon({ status }: { status: AnalysisSummary['status'] }) {
  if (status === 'RUNNING') return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
  if (status === 'FAILED') return <XCircle className="h-4 w-4 shrink-0 text-destructive" />
  return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
}

function ReportButton({
  study,
  analyses,
  isPro,
  proOffer,
}: {
  study: Study
  analyses: AnalysisSummary[]
  isPro: boolean
  proOffer: ReactNode
}) {
  const { t, lang, errorText } = useLabText()
  const [isOpen, setIsOpen] = useState(false)
  const [left, setLeft] = useState<string[]>([])
  const chosen = analyses.filter(({ id }) => !left.includes(id)).slice(0, 30)
  const report = useMutation({
    mutationFn: (format: 'docx' | 'xlsx') =>
      dataLabApi.report(
        study.id,
        chosen.map(({ id }) => id),
        format,
        lang,
      ),
    onSuccess: (blob, format) => {
      saveBlob(blob, `${study.topic.replace(/[\\/:*?"<>|]/g, ' ').slice(0, 80)}.${format}`)
      setIsOpen(false)
    },
    onError: (error) => toast.error(errorText(error)),
  })

  return (
    <>
      <Button type="button" variant="outline" size="lg" onClick={() => setIsOpen(true)}>
        {isPro ? <FileDown /> : <Crown className="text-amber-500" />}
        {t(`${BASE}.report`)}
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogTitle className="pr-8 text-lg font-semibold">{t(`${BASE}.report`)}</DialogTitle>
          <DialogDescription>{t(`${BASE}.${isPro ? 'reportText' : 'reportLocked'}`)}</DialogDescription>
          {isPro ? (
            <>
              <ul className="flex flex-col gap-2">
                {analyses.map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={!left.includes(item.id)}
                        onChange={(event) =>
                          setLeft(event.target.checked ? left.filter((id) => id !== item.id) : [...left, item.id])
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                      />
                      {titleOf(item, t)}
                    </label>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                {(['docx', 'xlsx'] as const).map((format) => (
                  <Button
                    key={format}
                    type="button"
                    size="lg"
                    variant={format === 'docx' ? 'default' : 'outline'}
                    disabled={report.isPending || !chosen.length}
                    onClick={() => report.mutate(format)}
                  >
                    {report.isPending && report.variables === format ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <FileDown />
                    )}
                    {format === 'docx' ? 'Word' : 'Excel'}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            proOffer
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
