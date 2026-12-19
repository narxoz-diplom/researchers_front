import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { adminDataLabApi, dataLabKeys } from '@/features/data-lab/api'
import type { LabLimits, LabSettings, LabStats, Page, ProPayment } from '@/features/data-lab/types'
import { LAB, formatSize } from '@/features/data-lab/useLabText'
import { Choice, Field } from '@/features/journal-finder/components/form-parts'
import { formatDate, formatNumber } from '@/features/journal-finder/useJournalText'
import { cn } from '@/lib/utils'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageHeader } from '@/shared/ui/PageHeader'

const BASE = 'admin.dataLab'
const TABS = ['payments', 'stats', 'history', 'settings'] as const
const TIME = new Intl.DateTimeFormat('ru', { dateStyle: 'short', timeStyle: 'short' })

/** Data Analysis Lab: limits and price, payments for PRO, use. Never the users' data. */
export function AdminDataLabPage() {
  const { t } = useTranslation()
  const [tab, setTab] = useState<(typeof TABS)[number]>('payments')

  return (
    <div className="pb-12">
      <PageHeader title={t(`${BASE}.title`)} subtitle={t(`${BASE}.subtitle`)} />
      <div role="tablist" className="mb-6 grid w-full max-w-2xl grid-cols-2 gap-1 rounded-lg border p-1 sm:grid-cols-4">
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
      {tab === 'payments' && <Payments />}
      {tab === 'stats' && <Stats />}
      {tab === 'history' && <HistoryTable />}
      {tab === 'settings' && <Settings />}
    </div>
  )
}

function Loading({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useTranslation()
  if (error) return <ErrorState message={t(`${BASE}.loadError`)} onRetry={retry} />
  return <Skeleton className="h-72 rounded-2xl" />
}

// ------------------------------------------------------------------ payments

function Payments() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<ProPayment['status'] | 'ALL'>('PENDING')
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: [...dataLabKeys.admin, 'payments', status, page],
    queryFn: () => adminDataLabApi.payments(status === 'ALL' ? undefined : status, page),
  })
  const decide = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'confirm' | 'reject' }) => adminDataLabApi.decide(id, action),
    onSuccess: (_, { action }) => toast.success(t(`${BASE}.payments.${action}ed`)),
    onError: () => toast.error(t(`${BASE}.payments.failed`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: dataLabKeys.admin }),
  })
  const ask = (payment: ProPayment, action: 'confirm' | 'reject') => {
    const values = { email: payment.email, amount: formatNumber(payment.amount), days: String(payment.days) }
    if (window.confirm(t(`${BASE}.payments.${action}Question`, values))) decide.mutate({ id: payment.id, action })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{t(`${BASE}.payments.text`)}</p>
      <Choice
        label={t(`${BASE}.payments.filter`)}
        options={(['PENDING', 'CONFIRMED', 'REJECTED', 'ALL'] as const).map((value) => ({
          value,
          text: t(`${BASE}.payments.status.${value}`),
        }))}
        isChosen={(value) => status === value}
        onToggle={(value) => {
          setStatus(value)
          setPage(1)
        }}
      />
      {!query.data && <Loading error={query.error} retry={() => void query.refetch()} />}
      {query.data?.data.length === 0 && (
        <p className="rounded-2xl border bg-card p-6 text-sm">{t(`${BASE}.payments.empty`)}</p>
      )}
      {query.data && query.data.data.length > 0 && (
        <ul className="flex flex-col gap-3">
          {query.data.data.map((payment) => (
            <li
              key={payment.id}
              className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 text-sm">
                <p className="font-semibold">
                  {formatNumber(payment.amount)} ₸ · {t(`${BASE}.payments.days`, { days: payment.days })}
                </p>
                <p className="truncate">
                  {payment.fullName} · {payment.email}
                </p>
                <p className="text-xs text-muted-foreground">
                  {TIME.format(new Date(payment.createdAt))}
                  {payment.reviewedAt &&
                    ` · ${t(`${BASE}.payments.status.${payment.status}`)} ${TIME.format(new Date(payment.reviewedAt))}`}
                  {payment.reviewedBy && `, ${payment.reviewedBy}`}
                </p>
              </div>
              {payment.status === 'PENDING' && (
                <div className="flex shrink-0 gap-2">
                  <Button type="button" size="lg" disabled={decide.isPending} onClick={() => ask(payment, 'confirm')}>
                    {t(`${BASE}.payments.confirm`)}
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    disabled={decide.isPending}
                    onClick={() => ask(payment, 'reject')}
                  >
                    {t(`${BASE}.payments.reject`)}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {query.data && <Pager meta={query.data.meta} onPage={setPage} />}
    </div>
  )
}

function Pager({ meta, onPage }: { meta: Page<unknown>['meta']; onPage: (page: number) => void }) {
  const { t } = useTranslation()
  const pages = Math.ceil(meta.total / meta.pageSize)
  if (pages < 2) return null
  return (
    <div className="flex items-center gap-3 text-sm">
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={t(`${BASE}.previous`)}
        disabled={meta.page <= 1}
        onClick={() => onPage(meta.page - 1)}
      >
        <ChevronLeft />
      </Button>
      <span className="tabular-nums">
        {meta.page} / {pages}
      </span>
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={t(`${BASE}.next`)}
        disabled={meta.page >= pages}
        onClick={() => onPage(meta.page + 1)}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}

// --------------------------------------------------------------------- stats

function Stats() {
  const { t } = useTranslation()
  const [days, setDays] = useState('30')
  const query = useQuery({
    queryKey: [...dataLabKeys.admin, 'stats', days],
    queryFn: () => adminDataLabApi.stats(Number(days)),
  })
  const { data } = query

  return (
    <div className="flex flex-col gap-6">
      <Choice
        label={t(`${BASE}.stats.period`)}
        options={['7', '30', '90', '365'].map((value) => ({ value, text: t(`${BASE}.stats.days`, { days: value }) }))}
        isChosen={(value) => days === value}
        onToggle={setDays}
      />
      {!data && <Loading error={query.error} retry={() => void query.refetch()} />}
      {data && (
        <>
          <p className="flex items-center gap-2 text-sm">
            {data.labAvailable ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            )}
            {t(`${BASE}.stats.${data.labAvailable ? 'labUp' : 'labDown'}`)}
          </p>
          <Totals totals={data.totals} />
          <StatsTable
            title={t(`${BASE}.stats.kinds`)}
            head={[t(`${BASE}.stats.kind`), t(`${BASE}.stats.done`), t(`${BASE}.stats.failed`)]}
            rows={data.kinds.map(({ kind, done, failed }) => [t(`${LAB}.kinds.${kind}.title`), done, failed])}
          />
          <StatsTable
            title={t(`${BASE}.stats.byDay`)}
            head={[
              t(`${BASE}.stats.day`),
              t(`${BASE}.stats.users`),
              t(`${BASE}.stats.runs`),
              t(`${BASE}.stats.aiRequests`),
            ]}
            rows={data.days.map((row) => [formatDate(row.day), row.users, row.runs, row.aiRequests]).reverse()}
          />
          <StatsTable
            title={t(`${BASE}.stats.topUsers`)}
            head={[
              t(`${BASE}.stats.user`),
              'PRO',
              t(`${BASE}.stats.files`),
              t(`${BASE}.stats.runs`),
              t(`${BASE}.stats.aiRequests`),
              t(`${BASE}.stats.tokens`),
            ]}
            rows={data.users.map((user) => [
              <span key="user">
                {user.fullName}
                <span className="block text-xs text-muted-foreground">{user.email}</span>
              </span>,
              user.proUntil ? formatDate(user.proUntil) : '—',
              user.files,
              user.runs,
              user.aiRequests,
              formatNumber(user.tokens),
            ])}
          />
        </>
      )}
    </div>
  )
}

function Totals({ totals }: { totals: LabStats['totals'] }) {
  const { t } = useTranslation()
  const items = [
    ['users', formatNumber(totals.users)],
    ['runs', formatNumber(totals.runs)],
    ['aiRequests', formatNumber(totals.aiRequests)],
    ['tokens', formatNumber(totals.tokens)],
    ['proUsers', formatNumber(totals.proUsers)],
    ['paid', `${formatNumber(totals.paidAmount)} ₸ (${totals.paidCount})`],
    ['pending', formatNumber(totals.pendingPayments)],
    ['storage', `${formatSize(totals.storageBytes)} (${totals.files})`],
  ]
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(([name, value]) => (
        <div key={name} className="rounded-2xl border bg-card p-4 shadow-sm">
          <dt className="text-xs text-muted-foreground">{t(`${BASE}.stats.${name}`)}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function StatsTable({ title, head, rows }: { title?: string; head: string[]; rows: ReactNode[][] }) {
  const { t } = useTranslation()
  return (
    <section>
      {title && <h2 className="mb-2 font-semibold">{title}</h2>}
      {rows.length === 0 ? (
        <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">{t(`${BASE}.noData`)}</p>
      ) : (
        <div className="max-h-96 overflow-auto rounded-2xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-muted">
              <tr>
                {head.map((name) => (
                  <th key={name} className="whitespace-nowrap px-4 py-2 font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t">
                  {row.map((cell, j) => (
                    <td key={j} className="px-4 py-2 tabular-nums">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

// ------------------------------------------------------------------- history

function HistoryTable() {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: [...dataLabKeys.admin, 'history', page],
    queryFn: () => adminDataLabApi.analyses(page),
  })
  if (!query.data) return <Loading error={query.error} retry={() => void query.refetch()} />
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{t(`${BASE}.historyText`)}</p>
      <StatsTable
        head={[
          t(`${BASE}.stats.day`),
          t(`${BASE}.stats.user`),
          t(`${BASE}.stats.kind`),
          t(`${BASE}.state`),
          t(`${BASE}.seconds`),
        ]}
        rows={query.data.data.map((row) => [
          TIME.format(new Date(row.createdAt)),
          row.email,
          t(`${LAB}.kinds.${row.kind}.title`) + (row.isDemo ? ' (demo)' : ''),
          t(`${LAB}.study.status.${row.status}`),
          row.seconds ?? '—',
        ])}
      />
      <Pager meta={query.data.meta} onPage={setPage} />
    </div>
  )
}

// ------------------------------------------------------------------ settings

const settingsKey = [...dataLabKeys.admin, 'settings']
const LIMITS: { name: keyof LabLimits; min: number; max: number }[] = [
  { name: 'aiPerDay', min: 0, max: 10_000 },
  { name: 'runsPerDay', min: 0, max: 10_000 },
  { name: 'files', min: 1, max: 1_000 },
  { name: 'fileMb', min: 1, max: 40 },
  { name: 'keepDays', min: 1, max: 730 },
]

function Settings() {
  const query = useQuery({ queryKey: settingsKey, queryFn: adminDataLabApi.settings })
  if (!query.data) return <Loading error={query.error} retry={() => void query.refetch()} />
  return <SettingsForm saved={query.data} />
}

function SettingsForm({ saved }: { saved: LabSettings }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [form, setForm] = useState(saved)
  const save = useMutation({
    mutationFn: adminDataLabApi.saveSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(settingsKey, data)
      setForm(data)
      toast.success(t(`${BASE}.settings.saved`))
    },
    onError: () => toast.error(t(`${BASE}.settings.failed`)),
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate(form)
  }
  const number = (
    id: string,
    label: string,
    value: number | null,
    range: { min: number; max: number },
    onChange: (value: number | null) => void,
    hint?: string,
  ) => (
    <Field key={id} id={id} label={label} hint={hint}>
      <Input
        id={id}
        type="number"
        required={!hint}
        min={range.min}
        max={range.max}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
        className="h-9"
      />
    </Field>
  )

  return (
    <form onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <h2 className="font-semibold">{t(`${BASE}.settings.price`)}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(`${BASE}.settings.priceText`)}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {number(
            'lab-price',
            t(`${BASE}.settings.proPrice`),
            form.proPrice,
            { min: 1, max: 10_000_000 },
            (proPrice) => setForm({ ...form, proPrice }),
            t(`${BASE}.settings.emptyPrice`),
          )}
          {number('lab-days', t(`${BASE}.settings.proDays`), form.proDays, { min: 1, max: 730 }, (proDays) =>
            setForm({ ...form, proDays: proDays ?? 0 }),
          )}
        </div>
      </section>
      <div className="grid gap-6 sm:grid-cols-2">
        {(['free', 'pro'] as const).map((plan) => (
          <section key={plan} className="rounded-2xl border bg-card p-5 shadow-sm">
            <h2 className="font-semibold">{plan.toUpperCase()}</h2>
            <div className="mt-4 flex flex-col gap-4">
              {LIMITS.map(({ name, ...range }) =>
                number(`lab-${plan}-${name}`, t(`${BASE}.settings.${name}`), form[plan][name], range, (value) =>
                  setForm({ ...form, [plan]: { ...form[plan], [name]: value ?? 0 } }),
                ),
              )}
            </div>
          </section>
        ))}
      </div>
      <Button type="submit" size="lg" className="w-fit" disabled={save.isPending}>
        {save.isPending && <Loader2 className="animate-spin" />}
        {t(`${BASE}.settings.save`)}
      </Button>
    </form>
  )
}
