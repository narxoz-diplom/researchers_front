import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Archive, Eye, FileArchive, Plus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { PageHeader } from '@/shared/ui/PageHeader'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { StatusBadge } from '@/shared/ui/StatusBadge'
import { api, extractApiError } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { Course } from '@/shared/types'
import { getCategoryLabels } from '@/features/courses/course-categories'
import { useDeleteCourse } from '@/features/courses/hooks/useDeleteCourse'
import { useAuthStore } from '@/features/auth/store/auth.store'

type Scope = 'mine' | 'all'

export function StudioCoursesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isAdmin = useAuthStore((s) => s.user?.role === 'ADMIN')
  // Admins manage every author's course from here; authors only see their own.
  // Kept in the URL so «back to Studio» returns to the same list.
  const [searchParams, setSearchParams] = useSearchParams()
  const scope: Scope = isAdmin && searchParams.get('scope') === 'all' ? 'all' : 'mine'
  const setScope = (s: Scope) => setSearchParams(s === 'all' ? { scope: 'all' } : {}, { replace: true })

  const { data: courses, isLoading, isError, refetch } = useQuery({
    queryKey: ['courses', 'mine', scope],
    queryFn: () =>
      api
        .get<Course[]>(API.courses.mine, { params: scope === 'all' ? { scope: 'all' } : {} })
        .then((r) => r.data),
  })

  const { mutate: createCourse, isPending: creating } = useMutation({
    mutationFn: () =>
      api.post<Course>(API.courses.create, {
        title: t('common.newCourse'),
        description: '',
        categories: ['publication'],
      }).then((r) => r.data),
    onSuccess: (course) => {
      void qc.invalidateQueries({ queryKey: ['courses', 'mine'] })
      navigate(`/studio/courses/${course.id}`)
    },
    onError: () => toast.error(t('studio.createFailed')),
  })

  const { confirmAndDelete } = useDeleteCourse()

  // Archive hides the course from the catalog (students lose access); publish brings it back.
  const { mutate: setStatus } = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'publish' | 'archive' }) =>
      api.post(action === 'publish' ? API.courses.publish(id) : API.courses.archive(id)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['courses'] })
      toast.success(t('studio.statusUpdated'))
    },
    onError: (err) =>
      toast.error(
        extractApiError(err)?.message === 'COURSE_CATEGORY_REQUIRED'
          ? t('studio.categoryRequired')
          : t('studio.statusFailed'),
      ),
  })

  if (isError) return <ErrorState onRetry={() => void refetch()} />

  return (
    <div>
      <PageHeader
        title={t('nav.studio')}
        subtitle={scope === 'all' ? t('studio.scopeAllSubtitle') : t('common.yourCourses')}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/studio/import')}>
              <FileArchive className="mr-2 h-4 w-4" />
              {t('studio.import.button')}
            </Button>
            <Button onClick={() => createCourse()} disabled={creating}>
              <Plus className="mr-2 h-4 w-4" />
              {t('common.newCourse')}
            </Button>
          </>
        }
      />

      {isAdmin && (
        <div className="mb-4 inline-flex rounded-lg border bg-muted/40 p-1" role="tablist">
          {(['mine', 'all'] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={scope === s}
              onClick={() => setScope(s)}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                scope === s ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {s === 'mine' ? t('studio.scopeMine') : t('studio.scopeAll')}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : !courses?.length ? (
        <EmptyState
          title={t('studio.emptyTitle')}
          description={t('studio.emptyDescription')}
          action={{ label: t('common.createCourse'), onClick: () => createCourse() }}
        />
      ) : (
        <div className="flex flex-col gap-2 pb-12">
          {courses.map((course) => (
            <div
              key={course.id}
              className="flex items-center gap-4 rounded-xl border bg-card p-4"
            >
              <button
                type="button"
                onClick={() => navigate(`/studio/courses/${course.id}`)}
                className="flex min-w-0 flex-1 items-center gap-4 rounded-lg text-left transition-colors hover:bg-muted/50 -m-1 p-1"
              >
                <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {course.coverUrl && (
                    <img src={course.coverUrl} alt="" className="h-full w-full object-cover" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{course.title}</p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <StatusBadge status={course.status} />
                    <span className="text-xs text-muted-foreground">
                      {getCategoryLabels(course, t).join(' · ')}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t('common.lessonsCount', { count: course.lessonsCount })}
                    </span>
                    {scope === 'all' && (
                      <span className="text-xs text-muted-foreground">· {course.author.fullName}</span>
                    )}
                  </div>
                </div>
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
                  <MoreHorizontal className="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => navigate(`/studio/courses/${course.id}`)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    {t('common.edit')}
                  </DropdownMenuItem>
                  {course.status === 'PUBLISHED' ? (
                    <DropdownMenuItem onClick={() => setStatus({ id: course.id, action: 'archive' })}>
                      <Archive className="mr-2 h-4 w-4" />
                      {t('studio.deactivate')}
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => setStatus({ id: course.id, action: 'publish' })}>
                      <Eye className="mr-2 h-4 w-4" />
                      {t('studio.activate')}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => confirmAndDelete(course)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    {t('common.delete')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
