import { useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { format, parseISO } from 'date-fns'
import { Eye, UserPlus, Users, UsersRound } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { adminStatsApi } from '@/features/admin-stats/api'
import { bucketize, granularityFor, type ChartPoint, type Granularity } from '@/features/admin-stats/chart-utils'
import { ChartCard } from '@/features/admin-stats/components/ChartCard'
import { ColumnChart } from '@/features/admin-stats/components/ColumnChart'
import { LineChart } from '@/features/admin-stats/components/LineChart'
import { StatTile } from '@/features/admin-stats/components/StatTile'
import { TopCourses } from '@/features/admin-stats/components/TopCourses'
import { STATS_PERIODS, type StatsPeriod } from '@/features/admin-stats/types'
import { getDateLocale } from '@/lib/date-locale'
import { cn } from '@/lib/utils'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageHeader } from '@/shared/ui/PageHeader'

/** Admin: how many people sign up and how often course pages are opened. */
export function AdminDashboardPage() {
  const { t, i18n } = useTranslation()
  const [period, setPeriod] = useState<StatsPeriod>(30)
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'stats', 'overview', period],
    queryFn: () => adminStatsApi.overview(period),
    // A new period keeps the old charts (dimmed) instead of flashing skeletons.
    placeholderData: keepPreviousData,
  })

  const locale = getDateLocale(i18n.language)
  const granularity = granularityFor(period)

  const charts = useMemo(() => {
    if (!data) return null
    const day = (d: string) => parseISO(d)
    // A year spans 13 calendar months, so the first and the last share a name: the first
    // one (and every January) carries the year.
    const axisLabel = (start: string, g: Granularity, index: number) =>
      g === 'month'
        ? format(day(start), index === 0 || start.slice(5, 7) === '01' ? 'LLL yy' : 'LLL', { locale })
        : format(day(start), 'd.MM')
    const title = (start: string, end: string, g: Granularity) =>
      g === 'day'
        ? format(day(start), 'd MMMM yyyy', { locale })
        : g === 'month'
          ? format(day(start), 'LLLL yyyy', { locale })
          : `${format(day(start), 'd MMM', { locale })} – ${format(day(end), 'd MMM yyyy', { locale })}`

    const signups: ChartPoint[] = bucketize(data.users.daily, granularity).map((b, i) => ({
      key: b.start,
      axisLabel: axisLabel(b.start, granularity, i),
      title: title(b.start, b.end, granularity),
      value: b.items.reduce((n, r) => n + r.signups, 0),
    }))
    const totals: ChartPoint[] = data.users.daily.map((r) => ({
      key: r.date,
      axisLabel: format(day(r.date), period > 90 ? 'LLL' : 'd.MM', { locale }),
      title: format(day(r.date), 'd MMMM yyyy', { locale }),
      value: r.total,
      details: [{ label: t('admin.dashboard.signupsUnit'), value: r.signups }],
    }))
    const views: ChartPoint[] = bucketize(data.views.daily, granularity).map((b, i) => ({
      key: b.start,
      axisLabel: axisLabel(b.start, granularity, i),
      title: title(b.start, b.end, granularity),
      value: b.items.reduce((n, r) => n + r.views, 0),
      // Distinct viewers do not add up across days, so a bucket shows the daily sum only for days.
      details:
        granularity === 'day'
          ? [{ label: t('admin.dashboard.viewersUnit'), value: b.items[0].viewers }]
          : undefined,
    }))
    return { signups, totals, views }
  }, [data, granularity, locale, period, t])

  if (isError) return <ErrorState onRetry={() => void refetch()} />

  return (
    <div className="pb-12">
      <PageHeader title={t('admin.dashboard.title')} subtitle={t('admin.dashboard.subtitle')} />

      <div className="mb-6 inline-flex rounded-xl border bg-muted/40 p-1" role="group" aria-label={t('admin.dashboard.periodLabel')}>
        {STATS_PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            aria-pressed={period === p}
            className={cn(
              'rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
              period === p ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t(`admin.dashboard.periods.${p}`)}
          </button>
        ))}
      </div>

      {isLoading || !data || !charts ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
          <Skeleton className="h-72 rounded-2xl sm:col-span-2" />
          <Skeleton className="h-72 rounded-2xl sm:col-span-2" />
        </div>
      ) : (
        <div className={cn('flex flex-col gap-4 transition-opacity', isFetching && 'opacity-60')}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label={t('admin.dashboard.totalUsers')}
              value={data.users.total}
              icon={<Users className="h-4 w-4" />}
              hint={t('admin.dashboard.totalUsersHint', {
                verified: data.users.verified,
                subscribers: data.users.subscribers,
                authors: data.users.authors,
              })}
            />
            <StatTile
              label={t('admin.dashboard.newSignups')}
              value={data.users.newInPeriod}
              previous={data.users.newInPreviousPeriod}
              icon={<UserPlus className="h-4 w-4" />}
            />
            <StatTile
              label={t('admin.dashboard.courseViews')}
              value={data.views.inPeriod}
              previous={data.views.trackingSince ? data.views.inPreviousPeriod : undefined}
              icon={<Eye className="h-4 w-4" />}
            />
            <StatTile
              label={t('admin.dashboard.viewers')}
              value={data.views.viewersInPeriod}
              icon={<UsersRound className="h-4 w-4" />}
              hint={t('admin.dashboard.viewersHint')}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title={t('admin.dashboard.signupsTitle')}
              subtitle={t(`admin.dashboard.signupsSubtitle.${granularity}`)}
              points={charts.signups}
              valueLabel={t('admin.dashboard.signupsUnit')}
            >
              <ColumnChart
                points={charts.signups}
                valueLabel={t('admin.dashboard.signupsUnit')}
                ariaLabel={t('admin.dashboard.signupsTitle')}
              />
            </ChartCard>
            <ChartCard
              title={t('admin.dashboard.totalTitle')}
              subtitle={t('admin.dashboard.totalSubtitle')}
              points={charts.totals}
              valueLabel={t('admin.dashboard.usersUnit')}
            >
              <LineChart
                points={charts.totals}
                valueLabel={t('admin.dashboard.usersUnit')}
                ariaLabel={t('admin.dashboard.totalTitle')}
              />
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            <ChartCard
              title={t('admin.dashboard.viewsTitle')}
              subtitle={t(`admin.dashboard.viewsSubtitle.${granularity}`)}
              points={charts.views}
              valueLabel={t('admin.dashboard.viewsUnit')}
            >
              <ColumnChart
                points={charts.views}
                valueLabel={t('admin.dashboard.viewsUnit')}
                ariaLabel={t('admin.dashboard.viewsTitle')}
              />
              <p className="mt-3 text-xs text-muted-foreground">
                {data.views.trackingSince
                  ? t('admin.dashboard.trackingNote', {
                      date: format(parseISO(data.views.trackingSince), 'd MMMM yyyy', { locale }),
                    })
                  : t('admin.dashboard.noViewsYet')}
              </p>
            </ChartCard>

            <section className="rounded-2xl border bg-card p-5 shadow-sm">
              <h2 className="font-semibold">{t('admin.dashboard.topTitle')}</h2>
              <p className="mt-0.5 mb-4 text-sm text-muted-foreground">{t('admin.dashboard.topSubtitle')}</p>
              {data.views.topCourses.length > 0 ? (
                <TopCourses courses={data.views.topCourses} />
              ) : (
                <p className="text-sm text-muted-foreground">{t('admin.dashboard.topEmpty')}</p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
