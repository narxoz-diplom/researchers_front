import { useRef, useState, type DragEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Download, FileSpreadsheet, FileText, Loader2, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/features/journal-finder/useJournalText'
import { cn } from '@/lib/utils'
import { dataLabApi, dataLabKeys } from '../api'
import type { LabFile, LabStatus, Study } from '../types'
import { LAB, formatSize, saveBlob, useLabText } from '../useLabText'
import { FileProfile } from './FileProfile'

const BASE = `${LAB}.files`

const formatList = (formats: string[]) => formats.map((format) => format.toUpperCase()).join(', ')

interface Props {
  study: Study
  status: LabStatus
  userId: string
  selected: LabFile | null
  onSelect: (id: string) => void
}

export function FilePanel({ study, status, userId, selected, onSelect }: Props) {
  const { t, lang, errorText } = useLabText()
  const queryClient = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [isOver, setIsOver] = useState(false)
  const [progress, setProgress] = useState(0)
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: dataLabKeys.study(userId, study.id) })
    void queryClient.invalidateQueries({ queryKey: dataLabKeys.status(userId) })
  }
  const added = {
    onSuccess: (file: LabFile) => onSelect(file.id),
    onError: (error: unknown) => toast.error(errorText(error)),
    onSettled: () => {
      setProgress(0)
      refresh()
    },
  }
  const upload = useMutation({
    mutationFn: (file: File) => dataLabApi.upload(study.id, file, lang, setProgress),
    ...added,
  })
  const demo = useMutation({ mutationFn: () => dataLabApi.addDemo(study.id, lang), ...added })
  const isBusy = upload.isPending || demo.isPending

  const take = (file: File | undefined) => {
    if (!file || isBusy) return
    const suffix = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!status.formats.includes(suffix)) {
      toast.error(t(`${BASE}.badFormat`, { formats: formatList(status.formats) }))
    } else if (file.size > status.limits.fileMb * 1024 * 1024) {
      toast.error(t(`${LAB}.errors.LAB_FILE_TOO_LARGE`))
    } else {
      upload.mutate(file)
    }
  }
  const drop = (event: DragEvent) => {
    event.preventDefault()
    setIsOver(false)
    take(event.dataTransfer.files[0])
  }

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold">{t(`${BASE}.title`)}</h2>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setIsOver(true)
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={drop}
        className={cn(
          'mt-4 flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors',
          isOver && 'border-primary bg-primary/5',
        )}
      >
        {isBusy ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
            <p className="text-sm" role="status">
              {upload.isPending && progress < 1
                ? t(`${BASE}.uploading`, { percent: Math.round(progress * 100) })
                : t(`${BASE}.checking`)}
            </p>
          </>
        ) : (
          <>
            <Upload className="h-7 w-7 text-primary" />
            <div>
              <p className="text-sm font-medium">{t(`${BASE}.drop`)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatList(status.formats)} · {t(`${BASE}.upTo`, { mb: status.limits.fileMb })}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" size="lg" onClick={() => input.current?.click()}>
                {t(`${BASE}.choose`)}
              </Button>
              {!study.files.some((file) => file.isDemo) && (
                <Button type="button" size="lg" variant="outline" onClick={() => demo.mutate()}>
                  {t(`${BASE}.demo`)}
                </Button>
              )}
            </div>
          </>
        )}
        <input
          ref={input}
          type="file"
          className="hidden"
          aria-label={t(`${BASE}.choose`)}
          accept={status.formats.map((format) => `.${format}`).join(',')}
          onChange={(event) => {
            take(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      <p className="mt-3 flex gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-primary" />
        {t(`${BASE}.privacy`, { days: status.limits.keepDays })}
      </p>

      {study.files.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {study.files.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              isSelected={file.id === selected?.id}
              onSelect={() => onSelect(file.id)}
              onRemoved={refresh}
            />
          ))}
        </ul>
      )}
      {selected && <FileProfile key={selected.id} id={selected.id} userId={userId} />}
    </section>
  )
}

function FileRow({
  file,
  isSelected,
  onSelect,
  onRemoved,
}: {
  file: LabFile
  isSelected: boolean
  onSelect: () => void
  onRemoved: () => void
}) {
  const { t, errorText } = useLabText()
  const onError = (error: unknown) => toast.error(errorText(error))
  const remove = useMutation({ mutationFn: () => dataLabApi.removeFile(file.id), onError, onSettled: onRemoved })
  const download = useMutation({
    mutationFn: () => dataLabApi.fileContent(file.id),
    onSuccess: (blob) => saveBlob(blob, file.name),
    onError,
  })
  const Icon = file.isText ? FileText : FileSpreadsheet

  return (
    <li
      className={cn(
        'flex items-center gap-1 rounded-xl border pr-2 transition-colors',
        isSelected ? 'border-primary bg-primary/5' : 'hover:bg-muted/50',
      )}
    >
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left"
      >
        <Icon className="h-5 w-5 shrink-0 text-primary" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{file.name}</span>
          <span className="block text-xs text-muted-foreground">
            {file.isDemo ? t(`${BASE}.isDemo`) : formatSize(file.size)} ·{' '}
            {t(`${BASE}.until`, { date: formatDate(file.expiresAt) })}
          </span>
        </span>
      </button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={t(`${BASE}.download`)}
        disabled={download.isPending}
        onClick={() => download.mutate()}
      >
        <Download />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={t(`${BASE}.remove`)}
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm(t(`${BASE}.removeConfirm`, { name: file.name }))) remove.mutate()
        }}
      >
        <Trash2 />
      </Button>
    </li>
  )
}
