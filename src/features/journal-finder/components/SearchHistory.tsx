import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { JournalSearchSummary } from '../types'
import { formatDate } from '../useJournalText'

const BASE = 'research.journalFinder.history'

interface Props {
  queryKey: readonly string[]
  load: () => Promise<JournalSearchSummary[]>
  remove: (id: string) => Promise<unknown>
  isOpening: boolean
  onOpen: (id: string) => void
}

/** Own earlier searches, shared by both journal services. */
export function SearchHistory({ queryKey, load, remove: removeSearch, isOpening, onOpen }: Props) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useQuery({ queryKey, queryFn: load })
  const remove = useMutation({
    mutationFn: removeSearch,
    onError: () => toast.error(t(`${BASE}.removeFailed`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })

  if (isLoading) return <Skeleton className="h-48 rounded-2xl" />
  if (isError) return <p className="text-sm text-destructive">{t(`${BASE}.loadFailed`)}</p>
  if (!data?.length) return <p className="rounded-2xl border bg-card p-6 text-sm">{t(`${BASE}.empty`)}</p>
  return (
    <div>
      <ul className="divide-y rounded-2xl border bg-card">
        {data.map(({ id, title, createdAt }) => (
          <li key={id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
            <button
              type="button"
              disabled={isOpening}
              onClick={() => onOpen(id)}
              className="min-w-0 flex-1 text-left text-sm hover:text-primary disabled:opacity-60"
            >
              <span className="block break-words font-medium">{title}</span>
              <span className="text-muted-foreground">{formatDate(createdAt)}</span>
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t(`${BASE}.remove`)}
              disabled={remove.isPending}
              onClick={() => remove.mutate(id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">{t(`${BASE}.note`)}</p>
    </div>
  )
}
