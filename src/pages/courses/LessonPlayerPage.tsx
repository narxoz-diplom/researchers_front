import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle, Download, Eye, FileText, List, Lock, Sparkles, Stethoscope } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/shared/ui/ErrorState'
import { api, extractApiError } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { downloadMaterialById } from '@/lib/cloudinary-download'
import { ProtectedVideoPlayer } from '@/features/lessons/components/ProtectedVideoPlayer'
import { MaterialViewer } from '@/features/lessons/components/MaterialViewer'
import type { Lesson, LessonMaterial } from '@/shared/types'
import { LessonChatPanel } from '@/features/ai/components/LessonChatPanel'
import { LessonMarkdownPreview } from '@/features/ai/components/LessonMarkdownPreview'
import { CourseCompletionCelebration } from '@/shared/ui/CourseCompletionCelebration'

interface CourseProgress {
  courseId: string
  totalLessons: number
  completedLessons: number
  percentage: number
  lastCompletedAt?: string
  lessons?: Array<{ lessonId: string; completedAt: string }>
}

export function LessonPlayerPage() {
  const { t } = useTranslation()
  const { cid, lessonId } = useParams<{ cid: string; lessonId: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const qc = useQueryClient()
  const [celebrate, setCelebrate] = useState(false)
  const [courseCelebrationOpen, setCourseCelebrationOpen] = useState(false)
  const [lessonsOpen, setLessonsOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  // Both choices are keyed by lesson, so moving to another lesson starts from its first video.
  const [videoChoice, setVideoChoice] = useState<{ lessonId: string; index: number } | null>(null)
  const [materialChoice, setMaterialChoice] = useState<{
    lessonId: string
    material: LessonMaterial
  } | null>(null)
  const videoIndex = videoChoice && videoChoice.lessonId === lessonId ? videoChoice.index : 0
  const openMaterial =
    materialChoice && materialChoice.lessonId === lessonId ? materialChoice.material : null

  const { data: lesson, isLoading, isError } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: () => api.get<Lesson>(API.lessons.byId(lessonId!)).then((r) => r.data),
    enabled: !!lessonId,
  })

  const { data: allLessons } = useQuery({
    queryKey: ['lessons', cid],
    queryFn: () => api.get<Lesson[]>(API.lessons.byCourse(cid!)).then((r) => r.data),
    enabled: !!cid,
  })

  const { data: progress } = useQuery({
    queryKey: ['progress', cid],
    queryFn: () =>
      api
        .get<CourseProgress>(API.progress.my, { params: { courseId: cid } })
        .then((r) => r.data),
    enabled: !!cid && user?.role === 'SUBSCRIBER',
  })

  const completedIds = new Set(progress?.lessons?.map((l) => l.lessonId) ?? [])
  const isCompleted = completedIds.has(lessonId!)

  const { mutate: toggleComplete, isPending } = useMutation({
    mutationFn: () =>
      isCompleted
        ? api.delete(API.lessons.complete(lessonId!))
        : api.post(API.lessons.complete(lessonId!)),
    onSuccess: () => {
      const wasCompleted = isCompleted
      const completesCourse =
        !wasCompleted &&
        progress &&
        progress.totalLessons > 0 &&
        progress.completedLessons + 1 >= progress.totalLessons

      void qc.invalidateQueries({ queryKey: ['progress', cid] })
      if (wasCompleted) {
        toast.success(t('lesson.markRemoved'))
      } else {
        setCelebrate(true)
        toast.success(t('lesson.markSuccess'), {
          description: completesCourse
            ? t('lesson.courseComplete.toastDescription')
            : t('lesson.markSuccessDescription'),
        })
        if (completesCourse) {
          setCourseCelebrationOpen(true)
        }
      }
    },
    onError: (err) => {
      const apiErr = extractApiError(err)
      if (apiErr?.message === 'SUBSCRIPTION_REQUIRED') {
        toast.error(t('lesson.subscriptionRequired'))
      } else {
        toast.error(t('lesson.markFailed'))
      }
    },
  })

  useEffect(() => {
    if (!celebrate) return
    const timer = window.setTimeout(() => setCelebrate(false), 1800)
    return () => window.clearTimeout(timer)
  }, [celebrate])

  if (isLoading) return <LessonSkeleton />
  if (isError) return (
    <ErrorState message={t('lesson.loadFailed')} />
  )
  if (!lesson) return null

  const currentIndex = allLessons?.findIndex((l) => l.id === lessonId) ?? -1
  const prevLesson = currentIndex > 0 ? allLessons?.[currentIndex - 1] : null
  const nextLesson = allLessons && currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null

  const mainVideo = lesson.videos[videoIndex] ?? lesson.videos[0]
  const showProgress = user?.role === 'SUBSCRIBER' && progress
  const showChat = user?.role === 'SUBSCRIBER'
  const courseDone = progress && progress.completedLessons >= progress.totalLessons && progress.totalLessons > 0

  return (
    <div className="pb-16">
      <CourseCompletionCelebration
        open={courseCelebrationOpen}
        onClose={() => setCourseCelebrationOpen(false)}
        totalLessons={progress?.totalLessons ?? 0}
      />

      <Button
        variant="ghost"
        size="sm"
        className="mt-4 mb-4 gap-1 text-muted-foreground"
        onClick={() => navigate(`/courses/${cid}`)}
      >
        <ArrowLeft className="h-4 w-4" />
        {t('common.backToCourse')}
      </Button>

      {showProgress && progress && (
        <div className="mb-6 flex flex-col gap-2 rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{t('common.courseProgress')}</span>
            <span className="text-muted-foreground">
              {t('common.progressOf', {
                completed: progress.completedLessons,
                total: progress.totalLessons,
                percent: progress.percentage,
              })}
            </span>
          </div>
          <Progress value={progress.percentage} className="h-2" />
          {courseDone && (
            <div className="mt-1 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-4 w-4" />
              {t('common.courseCompleted')}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {allLessons && allLessons.length > 0 && (
            <Sheet open={lessonsOpen} onOpenChange={setLessonsOpen}>
              <SheetTrigger
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-auto w-full justify-between py-2.5 lg:hidden',
                )}
              >
                <span className="truncate text-left">
                  {t('common.lessonOf', { current: currentIndex + 1, total: allLessons.length })}
                  {' — '}
                  {lesson.title}
                </span>
                <List className="h-4 w-4 shrink-0" />
              </SheetTrigger>
              <SheetContent side="bottom" className="max-h-[min(85dvh,32rem)] overflow-y-auto rounded-t-2xl">
                <SheetHeader className="pb-2">
                  <SheetTitle>{t('common.courseLessons')}</SheetTitle>
                </SheetHeader>
                <LessonListNav
                  lessons={allLessons}
                  courseId={cid!}
                  currentLessonId={lessonId!}
                  completedIds={completedIds}
                  onSelect={() => setLessonsOpen(false)}
                />
              </SheetContent>
            </Sheet>
          )}

          {mainVideo ? (
            <div className="flex flex-col gap-2">
              <ProtectedVideoPlayer key={mainVideo.id} video={mainVideo} />
              {lesson.videos.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {lesson.videos.map((v, idx) => (
                    <Button
                      key={v.id}
                      type="button"
                      size="sm"
                      variant={v.id === mainVideo.id ? 'default' : 'outline'}
                      onClick={() => setVideoChoice({ lessonId: lessonId!, index: idx })}
                    >
                      {idx + 1}. {v.title}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex aspect-video items-center justify-center rounded-2xl bg-muted">
              <Lock className="h-10 w-10 text-muted-foreground/30" />
            </div>
          )}

          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl font-semibold sm:text-2xl">{lesson.title}</h1>
                {allLessons && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t('common.lessonOf', { current: currentIndex + 1, total: allLessons.length })}
                  </p>
                )}
              </div>
              {showChat && (
                <Sheet open={chatOpen} onOpenChange={setChatOpen}>
                  <SheetTrigger
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'shrink-0 gap-1.5 border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 lg:hidden',
                    )}
                  >
                    <Sparkles className="h-4 w-4" />
                    {t('ai.chat.open')}
                  </SheetTrigger>
                  <SheetContent
                    side="right"
                    showCloseButton
                    className={cn(
                      'flex h-[100dvh] max-h-[100dvh] w-full max-w-none flex-col gap-0 rounded-none border-0 p-0',
                      'inset-0 !w-full !max-w-none data-[side=right]:inset-0 data-[side=right]:left-0 data-[side=right]:!w-full data-[side=right]:!max-w-none',
                      'sm:inset-y-0 sm:left-auto sm:right-0 sm:max-w-md sm:border-l',
                      '[&_[data-slot=sheet-close]]:z-10 [&_[data-slot=sheet-close]]:top-[max(0.75rem,env(safe-area-inset-top))]',
                    )}
                  >
                    <LessonChatPanel
                      key={lessonId}
                      lessonId={lessonId!}
                      className="min-h-0 flex-1"
                      showHeader
                      overlayMode
                    />
                  </SheetContent>
                </Sheet>
              )}
            </div>
          </div>

          {lesson.content && <LessonMarkdownPreview content={lesson.content} />}

          {lesson.materials.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{t('common.materials')}</h3>
              <p className="text-xs text-muted-foreground">{t('lesson.viewOnly')}</p>
              {lesson.materials.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-xl border bg-card p-3"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{m.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {(Number(m.sizeBytes) / 1024 / 1024).toFixed(2)} {t('common.mb')}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1.5"
                    onClick={() => setMaterialChoice({ lessonId: lessonId!, material: m })}
                  >
                    <Eye className="h-4 w-4" />
                    {t('lesson.openMaterial')}
                  </Button>
                  {/* The API marks what this viewer may keep: everything for the author/admins, all but PDF and slides for students. */}
                  {(m.downloadable ?? !!m.url) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground"
                      title={t('common.download')}
                      onClick={() => {
                        void downloadMaterialById(m.id, m.title).catch((err) => {
                          const apiErr = extractApiError(err) as { message?: string; detail?: string } | null
                          toast.error(t('common.downloadFailed'), {
                            description: [apiErr?.message, apiErr?.detail].filter(Boolean).join(' · ') || undefined,
                            duration: 10000,
                          })
                        })
                      }}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  )}
                  {user?.role === 'ADMIN' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground"
                      title={t('lesson.diagnose')}
                      onClick={() => {
                        void api
                          .get<Record<string, string>>(API.materials.diagnose(m.id))
                          .then((r) => {
                            const report = r.data
                            const ok = (v?: string) => /^(HTTP 20[06]|ok\b)/.test(v ?? '')
                            const verdict =
                              ok(report.localFile) || ok(report.direct) || ok(report.signed_upload)
                                ? t('lesson.diagnoseOkDirect')
                                : ok(report.adminDownload)
                                  ? t('lesson.diagnoseOkFallback')
                                  : t('lesson.diagnoseBroken')
                            const lines = [
                              verdict,
                              '',
                              ...Object.entries(report).map(([k, v]) => `${k}: ${v}`),
                            ]
                            console.info('material diagnostics', r.data)
                            toast.message(t('lesson.diagnose'), {
                              description: (
                                <div className="whitespace-pre-line break-all">{lines.join('\n')}</div>
                              ),
                              duration: 30000,
                            })
                          })
                          .catch((err) => toast.error(extractApiError(err)?.message ?? t('lesson.diagnoseFailed')))
                      }}
                    >
                      <Stethoscope className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <MaterialViewer material={openMaterial} onClose={() => setMaterialChoice(null)} />
            </div>
          )}

          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2">
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                disabled={!prevLesson}
                onClick={() => prevLesson && navigate(`/courses/${cid}/lessons/${prevLesson.id}`)}
              >
                {t('common.previous')}
              </Button>
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                disabled={!nextLesson}
                onClick={() => nextLesson && navigate(`/courses/${cid}/lessons/${nextLesson.id}`)}
              >
                {t('common.next')}
              </Button>
            </div>

            {user?.role === 'SUBSCRIBER' && (
              <Button
                variant={isCompleted ? 'outline' : 'default'}
                className={cn(
                  'w-full sm:w-auto',
                  isCompleted
                    ? 'border-emerald-500 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                    : celebrate
                      ? 'animate-pulse bg-emerald-500 hover:bg-emerald-500 text-white'
                      : '',
                )}
                disabled={isPending}
                onClick={() => toggleComplete()}
              >
                {isPending ? (
                  t('common.saving')
                ) : isCompleted ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    {t('common.completed')}
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    {t('common.markCompleted')}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        <aside className="hidden lg:flex flex-col gap-6">
          <LessonListNav
            lessons={allLessons ?? []}
            courseId={cid!}
            currentLessonId={lessonId!}
            completedIds={completedIds}
          />
          {showChat && (
            <div className="sticky top-20 flex h-[calc(100dvh-6rem)] min-h-[32rem] flex-col overflow-hidden rounded-2xl border bg-card shadow-sm ring-1 ring-border/50">
              <LessonChatPanel key={lessonId} lessonId={lessonId!} className="min-h-0 flex-1" />
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function LessonListNav({
  lessons,
  courseId,
  currentLessonId,
  completedIds,
  onSelect,
}: {
  lessons: Lesson[]
  courseId: string
  currentLessonId: string
  completedIds: Set<string>
  onSelect?: () => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="flex flex-col gap-1">
      <h3 className="mb-2 hidden text-sm font-semibold uppercase tracking-wide text-muted-foreground lg:block">
        {t('common.courseLessons')}
      </h3>
      {lessons.map((l, idx) => (
        <button
          key={l.id}
          type="button"
          onClick={() => {
            navigate(`/courses/${courseId}/lessons/${l.id}`)
            onSelect?.()
          }}
          className={cn(
            'relative flex items-center gap-3 rounded-xl p-2.5 text-left text-sm transition-colors',
            l.id === currentLessonId
              ? 'bg-primary/10 font-medium text-primary'
              : 'text-foreground hover:bg-muted',
          )}
        >
          <span className="w-5 shrink-0 text-right text-xs text-muted-foreground">{idx + 1}</span>
          <span className="min-w-0 flex-1 truncate">{l.title}</span>
          {completedIds.has(l.id) && (
            <CheckCircle className="ml-auto h-4 w-4 shrink-0 text-emerald-500" />
          )}
        </button>
      ))}
    </div>
  )
}

function LessonSkeleton() {
  return (
    <div className="pb-16">
      <Skeleton className="mt-4 mb-4 h-8 w-20" />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <Skeleton className="aspect-video rounded-2xl" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="hidden lg:flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  )
}
