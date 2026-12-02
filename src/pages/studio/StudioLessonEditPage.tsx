import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, FileText, Link2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { ErrorState } from '@/shared/ui/ErrorState'
import { MediaUploader } from '@/shared/ui/MediaUploader'
import { api, extractApiError } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { Lesson, LessonVectorIndexStatus } from '@/shared/types'
import { LessonGeneratePanel } from '@/features/ai/components/LessonGeneratePanel'
import { resolveStreamUrl } from '@/features/lessons/lib/stream-url'

interface LessonForm {
  title: string
  content: string
  isPublished: boolean
}

export function StudioLessonEditPage() {
  const { t } = useTranslation()
  const { id, lessonId } = useParams<{ id: string; lessonId: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [youtubeTitle, setYoutubeTitle] = useState('')
  const [attachingYoutube, setAttachingYoutube] = useState(false)

  const indexStatusRef = useRef<LessonVectorIndexStatus | undefined>(undefined)

  const { data: lesson, isLoading, isError } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: () => api.get<Lesson>(API.lessons.byId(lessonId!)).then((r) => r.data),
    enabled: !!lessonId,
    refetchInterval: (query) =>
      query.state.data?.vectorIndexStatus === 'INDEXING' ? 5000 : false,
  })

  useEffect(() => {
    const status = lesson?.vectorIndexStatus
    const prev = indexStatusRef.current
    if (prev === 'INDEXING' && status === 'FAILED') {
      toast.error(t('ai.index.failedToast', { jobId: lesson?.vectorIndexJobId ?? '—' }))
    }
    indexStatusRef.current = status
  }, [lesson?.vectorIndexStatus, lesson?.vectorIndexJobId, t])

  const { register, handleSubmit, reset, watch, setValue } = useForm<LessonForm>({
    defaultValues: { title: '', content: '', isPublished: false },
  })
  const isPublished = watch('isPublished')
  const formInitializedRef = useRef(false)

  useEffect(() => {
    formInitializedRef.current = false
  }, [lessonId])

  useEffect(() => {
    if (!lesson || lesson.id !== lessonId || formInitializedRef.current) return
    formInitializedRef.current = true
    reset({ title: lesson.title, content: lesson.content ?? '', isPublished: lesson.isPublished })
  }, [lesson, lessonId, reset])

  const { mutate: updateLesson, isPending: saving } = useMutation({
    mutationFn: (data: LessonForm) => api.patch(API.lessons.update(lessonId!), data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['lessons', id] })
      void qc.invalidateQueries({ queryKey: ['lesson', lessonId] })
      toast.success(t('studio.lessonSaved'))
      navigate(`/studio/courses/${id}`)
    },
    onError: () => toast.error(t('studio.lessonSaveFailed')),
  })

  const { mutate: deleteLesson } = useMutation({
    mutationFn: () => api.delete(API.lessons.delete(lessonId!)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['lessons', id] })
      navigate(`/studio/courses/${id}`)
      toast.success(t('studio.lessonDeleted'))
    },
  })

  const invalidateLesson = () => void qc.invalidateQueries({ queryKey: ['lesson', lessonId] })

  const mediaFolder = `courses/${id}/lessons/${lessonId}`

  if (isLoading) return <Skeleton className="h-96 rounded-2xl mt-8" />
  if (isError || !lesson) return <ErrorState />

  return (
    <div className="pb-16">
      <Button
        variant="ghost"
        size="sm"
        className="mt-4 mb-4 gap-1 text-muted-foreground"
        onClick={() => navigate(`/studio/courses/${id}`)}
      >
        <ArrowLeft className="h-4 w-4" />
        {t('common.backToCourse')}
      </Button>

      <form onSubmit={handleSubmit((d) => updateLesson(d))} className="flex flex-col gap-6">
        {lesson.vectorIndexStatus === 'INDEXING' ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
            {t('ai.index.indexing')}
          </div>
        ) : null}
        {lesson.vectorIndexStatus === 'FAILED' ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <p className="font-medium">{t('ai.index.failedTitle')}</p>
            <p className="mt-1">
              {t('ai.index.failedHint', {
                jobId: lesson.vectorIndexJobId ?? '—',
                errorId: lesson.vectorIndexErrorId ?? '—',
              })}
            </p>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <Input
            {...register('title')}
            className="text-2xl font-semibold border-none shadow-none px-0 h-auto focus-visible:ring-0 bg-transparent flex-1"
            placeholder={t('common.lessonTitle')}
          />
          <div className="flex items-center gap-3 shrink-0">
            <Badge variant={isPublished ? 'default' : 'secondary'}>
              {isPublished ? t('studio.lessonPublished') : t('studio.lessonDraft')}
            </Badge>
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input"
                {...register('isPublished')}
              />
              {t('studio.lessonAvailable')}
            </label>
          </div>
        </div>
        <p className="-mt-4 text-xs text-muted-foreground">{t('studio.lessonVisibilityHint')}</p>

        <div>
          <div className="mb-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Label>{t('common.lessonContent')}</Label>
            <LessonGeneratePanel
              lessonId={lessonId!}
              defaultBrief={lesson.title}
              vectorIndexStatus={lesson.vectorIndexStatus}
              vectorIndexJobId={lesson.vectorIndexJobId}
              onInsert={({ content, title }) => {
                setValue('content', content, { shouldDirty: true })
                if (title?.trim()) {
                  setValue('title', title.trim(), { shouldDirty: true })
                }
                toast.success(t('ai.generate.inserted'))
              }}
            />
          </div>
          <Textarea
            {...register('content')}
            rows={10}
            className="mt-1 resize-y font-mono text-sm"
            placeholder={t('common.lessonContentPlaceholder')}
          />
        </div>

        <Separator />

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">{t('common.video')}</h3>
          {lesson.videos.length > 0 && (
            <div className="flex flex-col gap-2">
              {lesson.videos.map((v) => (
                <div key={v.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                  <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-black flex items-center justify-center">
                    {v.source === 'YOUTUBE' ? (
                      v.youtubeVideoId ? (
                        <img
                          src={`https://img.youtube.com/vi/${v.youtubeVideoId}/mqdefault.jpg`}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Link2 className="h-6 w-6 text-red-500" />
                      )
                    ) : (
                      <video
                        src={v.url ?? resolveStreamUrl(v) ?? undefined}
                        className="h-full w-full object-cover"
                        muted
                        preload="metadata"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{v.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {v.source === 'YOUTUBE' ? 'YouTube' : t('common.uploadVideo')}
                      {v.durationSeconds > 0 && (
                        <>
                          {' · '}
                          {Math.floor(v.durationSeconds / 60)}:
                          {String(v.durationSeconds % 60).padStart(2, '0')}
                        </>
                      )}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    onClick={() =>
                      api.delete(API.videos.delete(v.id)).then(() => {
                        invalidateLesson()
                        toast.success(t('studio.videoDeleted'))
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <MediaUploader
            resourceType="video"
            folder={`${mediaFolder}/videos`}
            accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
            maxSizeMb={500}
            label={t('common.uploadVideo')}
            hint={t('common.videoHint')}
            onUploaded={async (result, file) => {
              const title = file.name.replace(/\.[^.]+$/, '') || t('studio.defaultVideoTitle')
              await api.post(API.videos.attach(lessonId!), {
                title,
                cloudinaryPublicId: result.public_id,
                url: result.secure_url,
                durationSeconds: Math.round(result.duration ?? 0),
                sizeBytes: result.bytes,
              })
              invalidateLesson()
              toast.success(t('studio.videoAttached'))
            }}
          />
          <div className="rounded-xl border bg-muted/30 p-4 flex flex-col gap-3">
            <p className="text-sm font-medium">{t('studio.youtubeVideo')}</p>
            <Input
              value={youtubeTitle}
              onChange={(e) => setYoutubeTitle(e.target.value)}
              placeholder={t('studio.youtubeTitlePlaceholder')}
            />
            <Input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder={t('studio.youtubeUrlPlaceholder')}
            />
            <Button
              type="button"
              variant="outline"
              disabled={!youtubeUrl.trim() || attachingYoutube}
              onClick={async () => {
                setAttachingYoutube(true)
                try {
                  await api.post(API.videos.attachYoutube(lessonId!), {
                    title: youtubeTitle.trim() || t('studio.defaultVideoTitle'),
                    youtubeUrl: youtubeUrl.trim(),
                  })
                  setYoutubeUrl('')
                  setYoutubeTitle('')
                  invalidateLesson()
                  toast.success(t('studio.videoAttached'))
                } catch (err) {
                  toast.error(
                    extractApiError(err)?.message === 'INVALID_YOUTUBE_URL'
                      ? t('studio.youtubeInvalidUrl')
                      : t('studio.youtubeAttachFailed'),
                  )
                } finally {
                  setAttachingYoutube(false)
                }
              }}
            >
              <Link2 className="mr-2 h-4 w-4 text-red-500" />
              {attachingYoutube ? t('common.processing') : t('studio.addYoutubeVideo')}
            </Button>
            <p className="text-xs text-muted-foreground">{t('studio.youtubeHint')}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">{t('common.materials')}</h3>
          {lesson.materials.length > 0 && (
            <div className="flex flex-col gap-2">
              {lesson.materials.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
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
                    variant="ghost"
                    size="icon"
                    type="button"
                    onClick={() =>
                      api.delete(API.materials.delete(m.id)).then(() => {
                        invalidateLesson()
                        toast.success(t('studio.materialDeleted'))
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <MediaUploader
            resourceType="raw"
            folder={`${mediaFolder}/materials`}
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            maxSizeMb={50}
            label={t('common.attachFile')}
            hint={t('common.materialHint')}
            onUploaded={async (result, file) => {
              await api.post(API.materials.attach(lessonId!), {
                title: file.name,
                cloudinaryPublicId: result.public_id,
                url: result.secure_url,
                mimeType: file.type || 'application/octet-stream',
                sizeBytes: result.bytes,
              })
              invalidateLesson()
              toast.success(t('studio.materialAttached'))
            }}
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving ? t('common.saving') : t('common.save')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="w-full sm:w-auto"
            onClick={() => deleteLesson()}
          >
            {t('common.deleteLesson')}
          </Button>
        </div>
      </form>
    </div>
  )
}
