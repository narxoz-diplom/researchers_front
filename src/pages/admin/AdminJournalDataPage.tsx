import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Loader2, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { journalDataApi, journalDataKey } from '@/features/journal-finder/api'
import { DataFileError, readMetrics, readScopusList } from '@/features/journal-finder/data-files'
import type { JournalDataKind, LoadedData, MetricRow, ScopusRow } from '@/features/journal-finder/types'
import { formatDate, formatNumber } from '@/features/journal-finder/useJournalText'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageHeader } from '@/shared/ui/PageHeader'

const BASE = 'admin.journalData'

/** Data behind Scopus Journal Finder: the official source list, quartiles and the OpenAlex key. */
export function AdminJournalDataPage() {
  const { t } = useTranslation()
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: journalDataKey, queryFn: journalDataApi.status })

  return (
    <div className="pb-12">
      <PageHeader title={t(`${BASE}.title`)} subtitle={t(`${BASE}.subtitle`)} />
      {isLoading && <Skeleton className="h-72 rounded-2xl" />}
      {isError && <ErrorState message={t(`${BASE}.loadError`)} onRetry={() => void refetch()} />}
      {data && (
        <div className="flex max-w-3xl flex-col gap-6">
          {!data.hasGeminiKey && (
            <p className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              {t(`${BASE}.noGemini`)}
            </p>
          )}
          <DataFileCard kind="SCOPUS" loaded={data.scopus} />
          <DataFileCard kind="METRICS" loaded={data.metrics} />
          <OpenAlexKeyCard hasKey={data.openAlex.hasApiKey} hint={data.openAlex.keyHint} />
        </div>
      )}
    </div>
  )
}

type ParsedFile = { name: string } & ({ scopus: ScopusRow[] } | { metrics: MetricRow[] })

function DataFileCard({ kind, loaded }: { kind: JournalDataKind; loaded: LoadedData | null }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [parsed, setParsed] = useState<ParsedFile | null>(null)
  const [isReading, setIsReading] = useState(false)
  const [label, setLabel] = useState('')
  const [asOf, setAsOf] = useState('')
  const [hasRights, setHasRights] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const text = `${BASE}.${kind === 'SCOPUS' ? 'scopus' : 'metrics'}`
  const refresh = () => queryClient.invalidateQueries({ queryKey: journalDataKey })

  const read = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setParsed(null)
    setIsReading(true)
    try {
      if (kind === 'SCOPUS') {
        const list = await readScopusList(file)
        setParsed({ name: file.name, scopus: list.rows })
        setLabel(list.name || file.name)
        setAsOf(list.asOf ?? '')
      } else {
        setParsed({ name: file.name, metrics: await readMetrics(file) })
        setLabel(file.name.replace(/\.\w+$/, ''))
        setAsOf('')
      }
    } catch (caught) {
      setError(caught instanceof DataFileError ? caught.code : 'broken')
    } finally {
      setIsReading(false)
    }
  }

  const load = useMutation({
    mutationFn: (file: ParsedFile) => journalDataApi.load({ label: label.trim(), asOf }, file, setProgress),
    onSuccess: (count) => {
      setParsed(null)
      setHasRights(false)
      toast.success(t(`${BASE}.loaded`, { count: formatNumber(count) } as Record<string, string>))
    },
    onError: () => setError('loadFailed'),
    onSettled: () => {
      setProgress(0)
      void refresh()
    },
  })
  const remove = useMutation({
    mutationFn: () => journalDataApi.remove(kind),
    onSettled: () => void refresh(),
    onError: () => toast.error(t(`${BASE}.removeFailed`)),
  })
  const rowCount = parsed ? ('scopus' in parsed ? parsed.scopus : parsed.metrics).length : 0

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold">{t(`${text}.title`)}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(`${text}.text`)}</p>
      {kind === 'SCOPUS' && (
        <a
          href="https://www.elsevier.com/products/scopus/content"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
        >
          elsevier.com/products/scopus/content
        </a>
      )}

      <div className="mt-4 flex items-start gap-3 rounded-xl border bg-muted/30 px-4 py-3 text-sm">
        {loaded && !loaded.isExpired ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        )}
        <div className="min-w-0 flex-1">
          {loaded ? (
            <>
              <p className="break-words font-medium">{loaded.label}</p>
              <p className="mt-0.5 text-muted-foreground">
                {t(`${BASE}.loadedMeta`, {
                  rows: formatNumber(loaded.rowCount),
                  date: formatDate(loaded.asOf),
                })}
              </p>
              {loaded.isExpired && <p className="mt-1 text-amber-700 dark:text-amber-400">{t(`${text}.expired`)}</p>}
            </>
          ) : (
            <p>{t(`${text}.empty`)}</p>
          )}
        </div>
        {loaded && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={remove.isPending}
            onClick={() => window.confirm(t(`${BASE}.removeConfirm`)) && remove.mutate()}
            aria-label={t(`${BASE}.remove`)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <input
        ref={input}
        type="file"
        accept={kind === 'SCOPUS' ? '.xlsx' : '.csv,.xlsx'}
        className="sr-only"
        tabIndex={-1}
        aria-label={t(`${BASE}.choose`)}
        onChange={(event) => {
          void read(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <Button
        type="button"
        variant="outline"
        className="mt-4 gap-2"
        disabled={isReading || load.isPending}
        onClick={() => input.current?.click()}
      >
        {isReading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {t(isReading ? `${BASE}.reading` : `${BASE}.choose`)}
      </Button>

      {parsed && (
        <form
          className="mt-5 flex flex-col gap-4 border-t pt-5"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)
            load.mutate(parsed)
          }}
        >
          <p className="text-sm">
            <span className="font-medium">{parsed.name}</span>
            {' · '}
            {t(`${BASE}.found`, { rows: formatNumber(rowCount) })}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              {t(`${BASE}.label`)}
              <Input
                required
                minLength={3}
                maxLength={120}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              {t(`${BASE}.asOf`)}
              <Input required type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} />
            </label>
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              checked={hasRights}
              onChange={(event) => setHasRights(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-primary"
            />
            {t(`${text}.rights`)}
          </label>
          <Button type="submit" disabled={!hasRights || load.isPending} className="w-fit gap-2">
            {load.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {load.isPending ? t(`${BASE}.loading`, { percent: Math.round(progress * 100) }) : t(`${BASE}.load`)}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {t(`${BASE}.errors.${error}`)}
        </p>
      )}
    </section>
  )
}

function OpenAlexKeyCard({ hasKey, hint }: { hasKey: boolean; hint?: string }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [apiKey, setApiKey] = useState('')
  const refresh = () => queryClient.invalidateQueries({ queryKey: journalDataKey })
  const save = useMutation({
    mutationFn: () => journalDataApi.saveKey(apiKey.trim()),
    onSuccess: () => {
      setApiKey('')
      toast.success(t(`${BASE}.openAlex.saved`))
    },
    onError: () => toast.error(t(`${BASE}.openAlex.failed`)),
    onSettled: () => void refresh(),
  })
  const remove = useMutation({
    mutationFn: journalDataApi.deleteKey,
    onError: () => toast.error(t(`${BASE}.openAlex.failed`)),
    onSettled: () => void refresh(),
  })

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold">{t(`${BASE}.openAlex.title`)}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(`${BASE}.openAlex.text`)}</p>
      <a
        href="https://openalex.org/settings/api"
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
      >
        openalex.org/settings/api
      </a>
      <p className="mt-4 rounded-xl border bg-muted/30 px-4 py-3 text-sm">
        {hasKey ? t(`${BASE}.openAlex.has`, { hint: hint ?? '' }) : t(`${BASE}.openAlex.none`)}
      </p>
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        <Input
          type="password"
          autoComplete="off"
          spellCheck={false}
          minLength={10}
          maxLength={200}
          required
          aria-label={t(`${BASE}.openAlex.title`)}
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
        />
        <Button type="submit" disabled={save.isPending || apiKey.trim().length < 10}>
          {t(`${BASE}.openAlex.save`)}
        </Button>
        {hasKey && (
          <Button type="button" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate()}>
            {t(`${BASE}.remove`)}
          </Button>
        )}
      </form>
    </section>
  )
}
