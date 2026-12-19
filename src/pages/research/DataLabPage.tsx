import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, FlaskConical, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { dataLabApi, dataLabKeys } from '@/features/data-lab/api'
import { AnalysisForm } from '@/features/data-lab/components/AnalysisForm'
import { ChatPanel } from '@/features/data-lab/components/ChatPanel'
import { FilePanel } from '@/features/data-lab/components/FilePanel'
import { PlanPanel, ProOffer } from '@/features/data-lab/components/PlanPanel'
import { ResultsPanel } from '@/features/data-lab/components/ResultsPanel'
import { StudyForm, StudyStart } from '@/features/data-lab/components/StudyStart'
import { defaultsOf } from '@/features/data-lab/kinds'
import type { LabOffer, LabStatus, Params, RunInput, Study } from '@/features/data-lab/types'
import { useLabFile } from '@/features/data-lab/useLabFile'
import { LAB, useLabText } from '@/features/data-lab/useLabText'
import { cn } from '@/lib/utils'

/** Data Analysis Lab: statistics, PLS-SEM, Python, R and interviews on the user's own data. */
export function DataLabPage() {
  const { t } = useLabText()
  const [search] = useSearchParams()
  const user = useAuthStore((state) => state.user)

  return (
    <div className="flex flex-col gap-8 pb-16">
      {/* An open study needs the room. */}
      {!(user && search.has('study')) && <Hero />}
      {/* Another account starts from a clean page. */}
      {user ? <Lab key={user.id} userId={user.id} /> : <Guest />}
      <p className="text-xs leading-relaxed text-muted-foreground">{t(`${LAB}.disclaimer`)}</p>
    </div>
  )
}

function Hero() {
  const { t } = useLabText()
  return (
    <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-primary">
          <FlaskConical className="h-3.5 w-3.5 shrink-0" />
          Data Analysis Lab
        </span>
        <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">Turn your data into scientific evidence.</h1>
        <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{t(`${LAB}.subtitle`)}</p>
      </div>
    </section>
  )
}

function Guest() {
  const { t } = useLabText()
  const areas = t(`${LAB}.areas`, { returnObjects: true }) as { title: string; text: string }[]
  return (
    <>
      <section className="flex flex-col items-start gap-4 rounded-2xl border bg-card p-6 shadow-sm">
        <p className="leading-relaxed">{t(`${LAB}.guest.text`)}</p>
        <Link
          to="/auth/login"
          state={{ from: { pathname: '/research-services/data-lab' } }}
          className={buttonVariants({ size: 'lg' })}
        >
          {t(`${LAB}.guest.login`)}
        </Link>
      </section>
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map(({ title, text }) => (
          <div key={title} className="rounded-2xl border bg-card p-6">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
    </>
  )
}

function Lab({ userId }: { userId: string }) {
  const { t, errorText } = useLabText()
  const [search, setSearch] = useSearchParams()
  const studyId = search.get('study')
  const status = useQuery({
    queryKey: dataLabKeys.status(userId),
    queryFn: dataLabApi.status,
    // A confirmed payment opens PRO without a reload.
    refetchInterval: ({ state }) => (state.data?.pendingPayment ? 30_000 : false),
  })
  const study = useQuery({
    queryKey: dataLabKeys.study(userId, studyId ?? ''),
    queryFn: () => dataLabApi.study(studyId ?? ''),
    enabled: !!studyId,
    retry: false,
  })
  const open = (id: string, analysisId?: string) =>
    setSearch(analysisId ? { study: id, analysis: analysisId } : { study: id })

  if (status.isError) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-6 text-sm">
        <p>{errorText(status.error)}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => void status.refetch()}>
          {t(`${LAB}.retry`)}
        </Button>
      </div>
    )
  }
  if (!status.data) return <Skeleton className="h-96 rounded-2xl" />

  return (
    <>
      {!status.data.labAvailable && (
        <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
          {t(`${LAB}.errors.LAB_UNAVAILABLE`)}
        </p>
      )}
      {!studyId && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <StudyStart userId={userId} onOpen={open} />
          <PlanPanel status={status.data} userId={userId} />
        </div>
      )}
      {studyId && study.isError && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-6 text-sm">
          <p>{errorText(study.error)}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setSearch({})}>
            {t(`${LAB}.study.back`)}
          </Button>
        </div>
      )}
      {studyId && !study.isError && !study.data && <Skeleton className="h-96 rounded-2xl" />}
      {studyId && study.data && (
        <Workspace
          key={studyId}
          study={study.data}
          status={status.data}
          userId={userId}
          openAnalysis={search.get('analysis')}
          onAnalysis={(id) => setSearch(id ? { study: studyId, analysis: id } : { study: studyId }, { replace: true })}
          onBack={() => setSearch({})}
        />
      )}
    </>
  )
}

function Workspace({
  study,
  status,
  userId,
  openAnalysis,
  onAnalysis,
  onBack,
}: {
  study: Study
  status: LabStatus
  userId: string
  openAnalysis: string | null
  onAnalysis: (id: string | null) => void
  onBack: () => void
}) {
  const { t, lang, errorText } = useLabText()
  const queryClient = useQueryClient()
  const [fileId, setFileId] = useState<string | null>(null)
  const [form, setForm] = useState<{ kind: string; params: Params }>({ kind: '', params: {} })
  const [isEditing, setIsEditing] = useState(false)
  const formBox = useRef<HTMLDivElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const file = study.files.find(({ id }) => id === fileId) ?? study.files.at(-1) ?? null
  const detail = useLabFile(userId, file?.id)
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: dataLabKeys.study(userId, study.id) })
    void queryClient.invalidateQueries({ queryKey: dataLabKeys.status(userId) })
  }
  const scrollTo = (box: { current: HTMLDivElement | null }) =>
    requestAnimationFrame(() => box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))

  const rename = useMutation({
    mutationFn: (input: { topic: string; goal?: string }) => dataLabApi.updateStudy(study.id, input),
    onSuccess: () => setIsEditing(false),
    onError: (error) => toast.error(errorText(error)),
    onSettled: refresh,
  })
  const run = useMutation({
    mutationFn: (input: RunInput) => dataLabApi.run(study.id, input, lang),
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries({ queryKey: dataLabKeys.study(userId, study.id) })
      onAnalysis(id)
      scrollTo(results)
    },
    onError: (error) => toast.error(errorText(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: dataLabKeys.status(userId) }),
  })
  const takeOffer = ({ kind, params }: LabOffer) => {
    setForm({ kind, params: { ...defaultsOf(kind), ...params } })
    scrollTo(formBox)
  }
  const select = (id: string) => {
    setFileId(id)
    setForm({ kind: '', params: {} })
  }
  const proOffer = <ProOffer status={status} userId={userId} />

  return (
    <div className="flex flex-col gap-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {t(`${LAB}.study.back`)}
        </button>
        {isEditing ? (
          <div className="mt-3 rounded-2xl border bg-card p-5">
            <StudyForm
              initial={study}
              submitText={t(`${LAB}.study.save`)}
              isSaving={rename.isPending}
              onSubmit={(input) => rename.mutate(input)}
            />
          </div>
        ) : (
          <div className="mt-2 flex items-start gap-2">
            <div className="min-w-0">
              <h2 className="break-words text-2xl font-semibold tracking-tight">{study.topic}</h2>
              {study.goal && (
                <p className="mt-1.5 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {study.goal}
                </p>
              )}
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={t(`${LAB}.study.edit`)}
              onClick={() => setIsEditing(true)}
            >
              <Pencil />
            </Button>
          </div>
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <FilePanel study={study} status={status} userId={userId} selected={file} onSelect={select} />
          <div ref={formBox} className="scroll-mt-24">
            {detail.data && (
              <AnalysisForm
                key={detail.data.id}
                status={status}
                file={detail.data}
                kind={form.kind}
                params={form.params}
                isRunning={run.isPending || study.analyses.some((item) => item.status === 'RUNNING')}
                proOffer={proOffer}
                onKind={(kind) => setForm({ kind, params: defaultsOf(kind) })}
                onParams={(params) => setForm((current) => ({ ...current, params }))}
                onRun={(input) => run.mutate(input)}
              />
            )}
          </div>
          <div
            ref={results}
            className={cn('scroll-mt-24', study.analyses.length ? 'min-h-[80dvh]' : !study.files.length && 'hidden')}
          >
            <ResultsPanel
              study={study}
              status={status}
              userId={userId}
              openId={openAnalysis}
              proOffer={proOffer}
              onOpen={onAnalysis}
            />
          </div>
        </div>
        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <ChatPanel study={study} status={status} userId={userId} fileId={file?.id} onOffer={takeOffer} />
          <PlanPanel status={status} userId={userId} />
        </div>
      </div>
    </div>
  )
}
