import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Mail, Phone } from 'lucide-react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { researchRequestsApi } from '@/features/research-services/api'
import { researchServiceTitleKey } from '@/features/research-services/services'
import {
  RESEARCH_REQUEST_STATUSES,
  type ResearchRequest,
  type ResearchRequestStatus,
} from '@/features/research-services/types'
import { getDateLocale } from '@/lib/date-locale'
import { cn } from '@/lib/utils'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageHeader } from '@/shared/ui/PageHeader'

const STATUS_STYLES: Record<ResearchRequestStatus, string> = {
  NEW: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  IN_PROGRESS: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  DONE: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  REJECTED: 'border-destructive/40 bg-destructive/10 text-destructive',
}

/** Admin: requests left on the «Research services» page. */
export function AdminResearchRequestsPage() {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<ResearchRequestStatus | 'ALL'>('NEW')

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'research-requests', filter],
    queryFn: () => researchRequestsApi.adminList(filter === 'ALL' ? undefined : filter),
  })
  const { data: stats } = useQuery({
    queryKey: ['admin', 'research-requests', 'stats'],
    queryFn: researchRequestsApi.adminStats,
  })

  if (isError) return <ErrorState onRetry={() => void refetch()} />

  const total = stats ? RESEARCH_REQUEST_STATUSES.reduce((n, s) => n + stats[s], 0) : null

  return (
    <div className="pb-12">
      <PageHeader title={t('admin.researchRequests.title')} subtitle={t('admin.researchRequests.subtitle')} />

      <div className="mb-6 flex flex-wrap gap-2">
        {(['ALL', ...RESEARCH_REQUEST_STATUSES] as const).map((f) => {
          const count = f === 'ALL' ? total : (stats?.[f] ?? null)
          return (
            <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>
              {f === 'ALL' ? t('admin.researchRequests.filterAll') : t(`research.statuses.${f}`)}
              {count != null && <span className="ml-1.5 opacity-70">{count}</span>}
            </Button>
          )
        })}
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : !data?.length ? (
        <EmptyState title={t('admin.researchRequests.empty')} />
      ) : (
        <div className="flex flex-col gap-3">
          {data.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </div>
      )}
    </div>
  )
}

function RequestCard({ request }: { request: ResearchRequest }) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [open, setOpen] = useState(request.status === 'NEW')
  const [note, setNote] = useState(request.adminNote ?? '')
  const dateLocale = getDateLocale(i18n.language)

  const { mutate: update, isPending } = useMutation({
    mutationFn: (patch: { status?: ResearchRequestStatus; adminNote?: string }) =>
      researchRequestsApi.adminUpdate(request.id, patch),
    onSuccess: (_, patch) => {
      void qc.invalidateQueries({ queryKey: ['admin', 'research-requests'] })
      toast.success(patch.status ? t('admin.researchRequests.statusChanged') : t('admin.researchRequests.noteSaved'))
    },
    onError: () => toast.error(t('admin.researchRequests.actionFailed')),
  })

  const isTranscription = request.serviceId === 'transcription'
  const details: { label: string; value: string | null }[] = isTranscription
    ? [
        {
          label: t('research.transcription.form.mediaLanguage'),
          value: request.mediaLanguage ? t(`research.transcription.languages.${request.mediaLanguage}`) : null,
        },
        {
          label: t('research.transcription.form.duration'),
          value: request.durationMinutes ? String(request.durationMinutes) : null,
        },
        { label: t('research.transcription.form.details'), value: request.dataInfo },
      ]
    : [
        { label: t('research.form.problem'), value: request.problem },
        { label: t('research.form.goal'), value: request.goal },
        { label: t('research.form.dataInfo'), value: request.dataInfo },
      ]

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{t(researchServiceTitleKey(request.serviceId))}</p>
            <Badge variant="outline" className={cn('w-fit', STATUS_STYLES[request.status])}>
              {t(`research.statuses.${request.status}`)}
            </Badge>
          </div>
          <p className="mt-1 break-words text-sm">
            {request.fullName}
            {request.organization && <span className="text-muted-foreground"> · {request.organization}</span>}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <a href={`mailto:${request.email}`} className="inline-flex items-center gap-1 break-all hover:text-primary">
              <Mail className="h-3.5 w-3.5" />
              {request.email}
            </a>
            {request.phone && (
              <a href={`tel:${request.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 hover:text-primary">
                <Phone className="h-3.5 w-3.5" />
                {request.phone}
              </a>
            )}
            <span>{format(new Date(request.createdAt), 'd MMM yyyy, HH:mm', { locale: dateLocale })}</span>
            <span className="uppercase">{request.language}</span>
          </p>
        </div>

        <Button size="sm" variant="ghost" className="shrink-0 self-start" onClick={() => setOpen((v) => !v)}>
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          <span className="sr-only">{t('admin.researchRequests.toggle')}</span>
        </Button>
      </div>

      {open && (
        <div className="mt-4 grid gap-5 border-t pt-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <dl className="flex flex-col gap-3 text-sm">
            {request.mediaUrl && (
              <div>
                <dt className="font-medium text-muted-foreground">{t('research.transcription.form.mediaUrl')}</dt>
                <dd className="mt-0.5 break-all">
                  <a
                    href={request.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    {request.mediaUrl}
                  </a>
                </dd>
              </div>
            )}
            {details
              .filter((d) => d.value)
              .map((d) => (
                <div key={d.label}>
                  <dt className="font-medium text-muted-foreground">{d.label}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap break-words">{d.value}</dd>
                </div>
              ))}
            {request.deadline && (
              <div>
                <dt className="font-medium text-muted-foreground">{t('research.form.deadline')}</dt>
                <dd className="mt-0.5">
                  {t(
                    isTranscription
                      ? `research.transcription.deadlines.${request.deadline}`
                      : `research.deadlines.${request.deadline}`,
                  )}
                </dd>
              </div>
            )}
            {request.userId && <p className="text-xs text-muted-foreground">{t('admin.researchRequests.fromAccount')}</p>}
          </dl>

          <div className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label>{t('admin.researchRequests.status')}</Label>
              <div className="flex flex-wrap gap-2">
                {RESEARCH_REQUEST_STATUSES.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={request.status === s ? 'default' : 'outline'}
                    disabled={isPending || request.status === s}
                    onClick={() => update({ status: s })}
                  >
                    {t(`research.statuses.${s}`)}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`note-${request.id}`}>{t('admin.researchRequests.note')}</Label>
              <Textarea
                id={`note-${request.id}`}
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('admin.researchRequests.notePlaceholder')}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={isPending || note.trim() === (request.adminNote ?? '')}
                onClick={() => update({ adminNote: note.trim() })}
              >
                {t('admin.researchRequests.saveNote')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
