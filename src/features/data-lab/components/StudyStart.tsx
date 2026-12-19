import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/features/journal-finder/components/form-parts'
import { formatDate } from '@/features/journal-finder/useJournalText'
import { cn } from '@/lib/utils'
import { dataLabApi, dataLabKeys } from '../api'
import type { StudyInput, StudyListItem } from '../types'
import { LAB, useLabText } from '../useLabText'

const BASE = `${LAB}.study`
/** Limit of the API (data-lab.dto.ts). */
const MIN_TOPIC = 3

/** Topic and goal: for a new study and for changing an old one. */
export function StudyForm({
  initial,
  submitText,
  isSaving,
  onSubmit,
}: {
  initial?: StudyInput
  submitText: string
  isSaving: boolean
  onSubmit: (input: StudyInput) => void
}) {
  const { t } = useLabText()
  const [topic, setTopic] = useState(initial?.topic ?? '')
  const [goal, setGoal] = useState(initial?.goal ?? '')
  const [isShort, setIsShort] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const isTooShort = topic.trim().length < MIN_TOPIC
    setIsShort(isTooShort)
    if (!isTooShort) onSubmit({ topic: topic.trim(), goal: goal.trim() })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field id="lab-topic" label={t(`${BASE}.topic`)}>
        <Input
          id="lab-topic"
          value={topic}
          maxLength={300}
          aria-invalid={isShort}
          placeholder={t(`${BASE}.topicPlaceholder`)}
          onChange={(event) => setTopic(event.target.value)}
          className="h-10"
        />
        {isShort && (
          <p role="alert" className="text-sm text-destructive">
            {t(`${BASE}.topicShort`)}
          </p>
        )}
      </Field>
      <Field id="lab-goal" label={t(`${BASE}.goal`)} hint={t(`${LAB}.form.optional`)}>
        <Textarea
          id="lab-goal"
          value={goal}
          maxLength={2000}
          placeholder={t(`${BASE}.goalPlaceholder`)}
          onChange={(event) => setGoal(event.target.value)}
          className="min-h-24"
        />
      </Field>
      <Button type="submit" size="lg" className="w-full sm:w-fit" disabled={isSaving}>
        {isSaving ? <Loader2 className="animate-spin" /> : <ArrowRight />}
        {submitText}
      </Button>
    </form>
  )
}

const TABS = ['studies', 'history'] as const

/** A new study next to the old ones and the history of all analyses. */
export function StudyStart({
  userId,
  onOpen,
}: {
  userId: string
  onOpen: (studyId: string, analysisId?: string) => void
}) {
  const { t, errorText } = useLabText()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<(typeof TABS)[number]>('studies')
  const studies = useQuery({ queryKey: dataLabKeys.studies(userId), queryFn: dataLabApi.studies })
  const create = useMutation({
    mutationFn: dataLabApi.createStudy,
    onSuccess: ({ id }) => {
      void queryClient.invalidateQueries({ queryKey: dataLabKeys.studies(userId) })
      onOpen(id)
    },
    onError: (error) => toast.error(errorText(error)),
  })

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
        <h2 className="mb-5 text-lg font-semibold">{t(`${BASE}.newTitle`)}</h2>
        <StudyForm
          submitText={t(`${BASE}.create`)}
          isSaving={create.isPending}
          onSubmit={(input) => create.mutate(input)}
        />
      </section>

      {studies.isLoading && <Skeleton className="h-32 rounded-2xl" />}
      {studies.isError && <p className="text-sm text-destructive">{errorText(studies.error)}</p>}
      {studies.data && studies.data.length > 0 && (
        <section>
          <div role="tablist" className="grid w-full max-w-md grid-cols-2 gap-1 rounded-lg border p-1">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={tab === item}
                onClick={() => setTab(item)}
                className={cn(
                  'rounded-md px-2 py-1.5 text-sm font-medium transition-colors',
                  tab === item ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
                )}
              >
                {t(`${BASE}.tabs.${item}`)}
              </button>
            ))}
          </div>
          <div className="mt-4">
            {tab === 'studies' ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {studies.data.map((study) => (
                  <StudyCard key={study.id} study={study} userId={userId} onOpen={() => onOpen(study.id)} />
                ))}
              </ul>
            ) : (
              <History userId={userId} onOpen={onOpen} />
            )}
          </div>
        </section>
      )}
    </div>
  )
}

function StudyCard({ study, userId, onOpen }: { study: StudyListItem; userId: string; onOpen: () => void }) {
  const { t, errorText } = useLabText()
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: () => dataLabApi.removeStudy(study.id),
    onError: (error) => toast.error(errorText(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: dataLabKeys.all(userId) }),
  })

  return (
    <li className="flex items-start gap-1 rounded-2xl border bg-card pr-2 pt-2 shadow-sm transition-colors hover:border-primary/40">
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 px-4 pb-4 pt-2 text-left">
        <span className="line-clamp-2 font-medium">{study.topic}</span>
        <span className="mt-1.5 block text-xs text-muted-foreground">
          {t(`${BASE}.meta`, {
            files: study.files,
            analyses: study.analyses,
            date: formatDate(study.updatedAt),
          })}
        </span>
      </button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={t(`${BASE}.remove`)}
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm(t(`${BASE}.removeConfirm`, { topic: study.topic }))) remove.mutate()
        }}
      >
        <Trash2 />
      </Button>
    </li>
  )
}

function History({ userId, onOpen }: { userId: string; onOpen: (studyId: string, analysisId: string) => void }) {
  const { t, errorText } = useLabText()
  const { data, error } = useQuery({ queryKey: dataLabKeys.history(userId), queryFn: dataLabApi.analyses })
  if (error) return <p className="text-sm text-destructive">{errorText(error)}</p>
  if (!data) return <Skeleton className="h-32 rounded-2xl" />
  if (!data.length) return <p className="rounded-2xl border bg-card p-6 text-sm">{t(`${BASE}.historyEmpty`)}</p>

  return (
    <ul className="divide-y rounded-2xl border bg-card">
      {data.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => onOpen(item.projectId, item.id)}
            className="flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {item.title || t(`${LAB}.kinds.${item.kind}.title`)}
              </span>
              <span className="block truncate text-xs text-muted-foreground">{item.topic}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {t(`${BASE}.status.${item.status}`)} · {formatDate(item.createdAt)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
