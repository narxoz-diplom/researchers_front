import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ImageOff, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { PageHeader } from '@/shared/ui/PageHeader'
import { ErrorState } from '@/shared/ui/ErrorState'
import { MediaUploader } from '@/shared/ui/MediaUploader'
import { api, extractApiError } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  COURSE_SECTION_CATEGORIES,
  getCourseCategories,
  isCourseSectionCategory,
  type CourseSectionCategory,
} from '@/features/courses/course-categories'
import { cn } from '@/lib/utils'

import type { Course, CourseReview, Lesson, LessonSummary, User } from '@/shared/types'
import { useDeleteCourse } from '@/features/courses/hooks/useDeleteCourse'

function CourseCoverPreview({ url }: { url: string }) {
  const { t } = useTranslation()
  const [error, setError] = useState(false)

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
        <ImageOff className="h-8 w-8" />
        <p className="text-xs">{t('studio.coverPreviewFailed')}</p>
      </div>
    )
  }

  return (
    <img
      src={url}
      alt={t('common.coverAlt')}
      className="h-full w-full object-cover"
      onError={() => setError(true)}
    />
  )
}

interface CourseForm {
  title: string
  description: string
  coverUrl: string
  priceAmount: string
  categories: CourseSectionCategory[]
  ratingAvg: string
  ratingCount: string
  authorId: string
  coAuthorIds: string[]
}

/** Pill-style multi-select used for categories and co-authors. */
function ChipToggle({
  active,
  onToggle,
  children,
}: {
  active: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={cn(
        'rounded-full border px-3 py-1.5 text-sm transition-colors',
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'text-muted-foreground hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

export function StudioCourseEditPage() {
  const { t } = useTranslation()
  const isAdmin = useAuthStore((s) => s.user?.role === 'ADMIN')
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  // Admins come here from «All courses» and go back there.
  const studioHome = isAdmin ? '/studio?scope=all' : '/studio'

  const { data: course, isLoading, isError } = useQuery({
    queryKey: ['course', id],
    queryFn: () => api.get<Course>(API.courses.byId(id!)).then((r) => r.data),
    enabled: !!id,
  })

  // Admins can hand the course to another approved author (or admin) and pick co-authors.
  const { data: authors } = useQuery({
    queryKey: ['admin', 'approved-authors'],
    queryFn: async () => {
      const [authorsRes, adminsRes] = await Promise.all([
        api.get<{ data: User[] }>(API.users.list, { params: { role: 'AUTHOR', pageSize: 100 } }),
        api.get<{ data: User[] }>(API.users.list, { params: { role: 'ADMIN', pageSize: 100 } }),
      ])
      return [
        ...authorsRes.data.data.filter((a) => a.authorStatus === 'APPROVED'),
        ...adminsRes.data.data,
      ]
    },
    enabled: isAdmin,
  })

  const { confirmAndDelete, isDeleting } = useDeleteCourse(() => navigate(studioHome))

  const { data: lessons, isLoading: lessonsLoading } = useQuery({
    queryKey: ['lessons', id],
    queryFn: () => api.get<LessonSummary[]>(API.lessons.byCourse(id!)).then((r) => r.data),
    enabled: !!id,
  })

  const { data: reviews } = useQuery({
    queryKey: ['course-reviews', id],
    queryFn: () => api.get<CourseReview[]>(API.courses.reviews(id!)).then((r) => r.data),
    enabled: !!id,
  })
  const [reviewName, setReviewName] = useState('')
  const [reviewText, setReviewText] = useState('')
  const { mutate: addReview, isPending: addingReview } = useMutation({
    mutationFn: () =>
      api.post(API.courses.reviews(id!), {
        authorName: reviewName.trim(),
        text: reviewText.trim(),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['course-reviews', id] })
      setReviewName('')
      setReviewText('')
      toast.success(t('studio.reviewAdded'))
    },
    onError: () => toast.error(t('studio.reviewSaveFailed')),
  })
  const { mutate: deleteReview } = useMutation({
    mutationFn: (reviewId: string) => api.delete(API.courses.review(id!, reviewId)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['course-reviews', id] }),
    onError: () => toast.error(t('studio.reviewSaveFailed')),
  })

  const { register, handleSubmit, reset, control, setValue } = useForm<CourseForm>({
    defaultValues: {
      title: '',
      description: '',
      coverUrl: '',
      priceAmount: '',
      categories: [],
      ratingAvg: '',
      ratingCount: '',
      authorId: '',
      coAuthorIds: [],
    },
  })

  useEffect(() => {
    if (course) {
      reset({
        title: course.title,
        description: course.description ?? '',
        coverUrl: course.coverUrl ?? '',
        priceAmount: String((course.priceCents ?? 0) / 100),
        categories: getCourseCategories(course).filter(isCourseSectionCategory),
        ratingAvg: String(course.ratingAvg ?? 0),
        ratingCount: String(course.ratingCount ?? 0),
        authorId: course.author.id,
        coAuthorIds: (course.authors ?? [])
          .filter((a) => a.id !== course.author.id)
          .map((a) => a.id),
      })
    }
  }, [course, reset])

  const coverPreview = useWatch({ control, name: 'coverUrl' })
  // Admins may hand the course over; the chosen owner never doubles as a co-author.
  const selectedAuthorId = useWatch({ control, name: 'authorId' })

  const { mutate: updateCourse, isPending: saving } = useMutation({
    mutationFn: (data: CourseForm) => {
      const priceAmount = Number.parseFloat(data.priceAmount.replace(',', '.'))
      const priceCents = Number.isFinite(priceAmount) ? Math.round(priceAmount * 100) : 0
      return api.patch(API.courses.update(id!), {
        title: data.title,
        description: data.description,
        coverUrl: data.coverUrl.trim() || null,
        priceCents,
        categories: data.categories,
        // Ratings are curated by admins; the API ignores them from authors.
        ...(isAdmin
          ? {
              ratingAvg: Number.parseFloat(data.ratingAvg.replace(',', '.')) || 0,
              ratingCount: Number.parseInt(data.ratingCount, 10) || 0,
              ...(data.authorId && data.authorId !== course?.author.id ? { authorId: data.authorId } : {}),
              coAuthorIds: data.coAuthorIds.filter((cid) => cid !== data.authorId),
            }
          : {}),
      })
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['course', id] })
      void qc.invalidateQueries({ queryKey: ['courses', 'mine'] })
      toast.success(t('studio.saved'))
      navigate(studioHome)
    },
    onError: (err) =>
      toast.error(
        extractApiError(err)?.message === 'AUTHOR_NOT_APPROVED'
          ? t('studio.authorNotApproved')
          : t('studio.saveFailed'),
      ),
  })

  const { mutate: changeStatus } = useMutation({
    mutationFn: (action: 'publish' | 'archive' | 'draft') => {
      const url =
        action === 'publish'
          ? API.courses.publish(id!)
          : action === 'archive'
            ? API.courses.archive(id!)
            : API.courses.draft(id!)
      return api.post(url)
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['course', id] })
      toast.success(t('studio.statusUpdated'))
    },
    onError: (err) => {
      const code = extractApiError(err)?.message
      if (code === 'COURSE_CATEGORY_REQUIRED') {
        toast.error(t('studio.categoryRequired'))
        return
      }
      toast.error(t('studio.statusFailed'))
    },
  })

  const { mutate: createLesson, isPending: creatingLesson } = useMutation({
    mutationFn: () => {
      const nextOrderNumber =
        (lessons ?? []).reduce((max, l) => Math.max(max, l.orderNumber), 0) + 1
      return api
        .post<Lesson>(API.lessons.create(id!), {
          title: t('common.newLesson'),
          content: '',
          orderNumber: nextOrderNumber,
        })
        .then((r) => r.data)
    },
    onSuccess: (lesson) => {
      void qc.invalidateQueries({ queryKey: ['lessons', id] })
      navigate(`/studio/courses/${id}/lessons/${lesson.id}`)
    },
    onError: () => toast.error(t('studio.createLessonFailed')),
  })

  if (isLoading) return <Skeleton className="h-96 rounded-2xl mt-8" />
  if (isError || !course) return <ErrorState />

  return (
    <div className="pb-16">
      <Button
        variant="ghost"
        size="sm"
        className="mt-4 mb-4 gap-1 text-muted-foreground"
        onClick={() => navigate(studioHome)}
      >
        <ArrowLeft className="h-4 w-4" />
        {t('nav.studio')}
      </Button>

      <div className="grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <PageHeader title={t('common.course')} />
          <form onSubmit={handleSubmit((d) => updateCourse(d))} className="flex flex-col gap-4">
            <div className="rounded-xl border bg-muted/30 p-3">
              <Label>{t('common.status')}</Label>
              <Select
                value={course.status}
                onValueChange={(v) => {
                  if (v === course.status) return
                  if (v === 'PUBLISHED') changeStatus('publish')
                  else if (v === 'ARCHIVED') changeStatus('archive')
                  else if (v === 'DRAFT') changeStatus('draft')
                }}
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue>{t(`statuses.${course.status}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">{t('statuses.DRAFT')}</SelectItem>
                  <SelectItem value="PUBLISHED">{t('statuses.PUBLISHED')}</SelectItem>
                  <SelectItem value="ARCHIVED">{t('statuses.ARCHIVED')}</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">{t('studio.statusHelp')}</p>
            </div>

            <div>
              <Label>{t('common.title')}</Label>
              <Input {...register('title')} className="mt-1" />
            </div>
            <div>
              <Label>{t('common.description')}</Label>
              <Textarea {...register('description')} rows={4} className="mt-1 resize-none" />
              <p className="mt-1 text-xs text-muted-foreground">{t('studio.descriptionLinkHint')}</p>
            </div>

            <div>
              <Label>{t('common.price')}</Label>
              <Input
                {...register('priceAmount')}
                className="mt-1"
                type="number"
                min={0}
                step="1"
                placeholder="4990"
              />
            </div>

            <div>
              <Label>{t('common.category')}</Label>
              <Controller
                name="categories"
                control={control}
                render={({ field }) => (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {COURSE_SECTION_CATEGORIES.map((cat) => {
                      const active = field.value.includes(cat)
                      return (
                        <ChipToggle
                          key={cat}
                          active={active}
                          onToggle={() =>
                            field.onChange(
                              active
                                ? field.value.filter((c) => c !== cat)
                                : [...field.value, cat],
                            )
                          }
                        >
                          {t(`landing.nav.${cat}`)}
                        </ChipToggle>
                      )
                    })}
                  </div>
                )}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {t('studio.categoryHelp')}
                {isAdmin && (
                  <>
                    {' '}
                    <Link to="/studio/sections" className="text-primary underline underline-offset-2">
                      {t('studio.sections.editLink')}
                    </Link>
                  </>
                )}
              </p>
            </div>

            {isAdmin && (
              <div>
                <Label>{t('studio.authorLabel')}</Label>
                <Controller
                  name="authorId"
                  control={control}
                  render={({ field }) => {
                    const options = [
                      course.author,
                      ...(authors ?? []).filter((a) => a.id !== course.author.id),
                    ]
                    return (
                      <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                        <SelectTrigger className="mt-1 w-full">
                          <SelectValue>
                            {options.find((a) => a.id === field.value)?.fullName ?? course.author.fullName}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {options.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.fullName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )
                  }}
                />
                <p className="mt-1 text-xs text-muted-foreground">{t('studio.authorHelp')}</p>
              </div>
            )}

            {isAdmin && (
              <div>
                <Label>{t('studio.coAuthorsLabel')}</Label>
                <Controller
                  name="coAuthorIds"
                  control={control}
                  render={({ field }) => {
                    const ownerId = selectedAuthorId || course.author.id
                    // Current co-authors stay visible even when the admin list misses them.
                    const base = authors ?? []
                    const current = (course.authors ?? []).filter(
                      (a) => !base.some((b) => b.id === a.id),
                    )
                    const options = [...base, ...current].filter((a) => a.id !== ownerId)
                    if (!options.length) {
                      return (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t('studio.coAuthorsEmpty')}
                        </p>
                      )
                    }
                    return (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {options.map((a) => {
                          const active = field.value.includes(a.id)
                          return (
                            <ChipToggle
                              key={a.id}
                              active={active}
                              onToggle={() =>
                                field.onChange(
                                  active
                                    ? field.value.filter((cid) => cid !== a.id)
                                    : [...field.value, a.id],
                                )
                              }
                            >
                              {a.fullName}
                            </ChipToggle>
                          )
                        })}
                      </div>
                    )
                  }}
                />
                <p className="mt-1 text-xs text-muted-foreground">{t('studio.coAuthorsHelp')}</p>
              </div>
            )}

            {isAdmin && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>{t('common.rating')}</Label>
                <Input
                  {...register('ratingAvg')}
                  className="mt-1"
                  type="number"
                  min={0}
                  max={5}
                  step="0.1"
                />
              </div>
              <div>
                <Label>{t('common.ratingCount')}</Label>
                <Input
                  {...register('ratingCount')}
                  className="mt-1"
                  type="number"
                  min={0}
                  step="1"
                />
              </div>
            </div>
            )}

            <div>
              <Label>{t('common.cover')}</Label>
              <input type="hidden" {...register('coverUrl')} />
              <div className="mt-2">
                <MediaUploader
                  resourceType="image"
                  folder={`courses/${id}/cover`}
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  maxSizeMb={5}
                  label={t('common.uploadCover')}
                  hint={t('common.coverHint')}
                  onUploaded={(result) => {
                    setValue('coverUrl', result.secure_url, { shouldDirty: true })
                    toast.success(t('studio.coverUploaded'))
                  }}
                />
              </div>
              <div className="mt-2 aspect-video overflow-hidden rounded-xl border bg-muted">
                {coverPreview ? (
                  <CourseCoverPreview key={coverPreview} url={coverPreview} />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
                    <ImageOff className="h-8 w-8" />
                  </div>
                )}
              </div>
              {coverPreview && (
                <p className="mt-1 text-xs text-muted-foreground">{t('studio.coverSaveHint')}</p>
              )}
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-destructive/30 p-4">
            <p className="text-sm font-medium">{t('studio.dangerZone')}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t('studio.deleteHelp')}</p>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="mt-3"
              disabled={isDeleting}
              onClick={() => confirmAndDelete(course)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {t('studio.deleteCourse')}
            </Button>
          </div>
        </div>

        <Separator orientation="vertical" className="hidden lg:block" />

        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
            <h2 className="text-lg font-semibold">{t('common.lessons')}</h2>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button
                size="sm"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => navigate(`/studio/courses/${id}/enrollments`)}
              >
                {t('common.studentEnrollments')}
              </Button>
              <Button
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => createLesson()}
                disabled={creatingLesson}
              >
                <Plus className="mr-2 h-4 w-4" />
                {t('common.addLesson')}
              </Button>
            </div>
          </div>

          {course.status === 'PUBLISHED' && lessons && !lessons.some((l) => l.isPublished) && (
            <p className="mb-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
              {t('studio.noVisibleLessonsWarning')}
            </p>
          )}

          {lessonsLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}
            </div>
          ) : !lessons?.length ? (
            <p className="text-sm text-muted-foreground">{t('common.noLessonsYet')}</p>
          ) : (
            <div className="flex flex-col gap-1">
              {lessons.map((lesson, idx) => (
                <button
                  key={lesson.id}
                  onClick={() => navigate(`/studio/courses/${id}/lessons/${lesson.id}`)}
                  className="flex items-center gap-3 rounded-xl p-3 text-left hover:bg-muted transition-colors"
                >
                  <span className="text-xs text-muted-foreground w-5 text-right shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-medium truncate flex-1">{lesson.title}</span>
                  <Badge variant={lesson.isPublished ? 'default' : 'secondary'} className="shrink-0 text-xs">
                    {lesson.isPublished ? t('studio.lessonPublished') : t('studio.lessonDraft')}
                  </Badge>
                </button>
              ))}
            </div>
          )}

          <div className="mt-10">
            <h2 className="text-lg font-semibold">{t('studio.reviewsTitle')}</h2>
            <p className="mb-3 mt-1 text-xs text-muted-foreground">{t('studio.reviewsHelp')}</p>
            {!!reviews?.length && (
              <div className="mb-4 flex flex-col gap-2">
                {reviews.map((review) => (
                  <div key={review.id} className="flex items-start gap-3 rounded-xl border bg-card p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{review.authorName}</p>
                      <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                        {review.text}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0 text-destructive"
                      onClick={() => {
                        if (window.confirm(t('studio.reviewDeleteConfirm'))) deleteReview(review.id)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2 rounded-xl border p-3">
              <Input
                placeholder={t('studio.reviewNamePlaceholder')}
                value={reviewName}
                maxLength={120}
                onChange={(e) => setReviewName(e.target.value)}
              />
              <Textarea
                placeholder={t('studio.reviewTextPlaceholder')}
                rows={3}
                maxLength={2000}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                disabled={addingReview || reviewName.trim().length === 0 || reviewText.trim().length === 0}
                onClick={() => addReview()}
              >
                <Plus className="mr-2 h-4 w-4" />
                {t('studio.reviewAdd')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
