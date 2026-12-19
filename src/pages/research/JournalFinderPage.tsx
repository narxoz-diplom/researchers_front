import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpenCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { journalFinderApi, journalFinderKeys } from '@/features/journal-finder/api'
import { JournalCard } from '@/features/journal-finder/components/JournalCard'
import { SearchForm } from '@/features/journal-finder/components/SearchForm'
import { SearchResults } from '@/features/journal-finder/components/SearchResults'
import type { JournalSearch, SearchInput } from '@/features/journal-finder/types'
import { formatDate } from '@/features/journal-finder/useJournalText'
import { cn } from '@/lib/utils'
import { extractApiError } from '@/shared/api/axios'

const BASE = 'research.journalFinder'
const PATH = '/research-services/journal-finder'

const ERRORS: Record<string, string> = {
  JOURNAL_SEARCH_LIMIT_EXCEEDED: 'limit',
  JOURNAL_SEARCH_NEEDS_ENGLISH: 'needsEnglish',
  JOURNAL_SEARCH_UNAVAILABLE: 'unavailable',
}

/** «Scopus Journal Finder»: journals that fit an article, with their official Scopus status. */
export function JournalFinderPage() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  // Another account starts from a clean page.
  return (
    <div className="flex flex-col gap-10 pb-16">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-primary">
            <BookOpenCheck className="h-3.5 w-3.5" />
            {t(`${BASE}.badge`)}
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">Scopus Journal Finder</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{t(`${BASE}.subtitle`)}</p>
        </div>
      </section>
      <Finder key={user?.id ?? 'guest'} userId={user?.id ?? null} />
      <section className="grid gap-5 md:grid-cols-2">
        {(['free', 'pro'] as const).map((plan) => (
          <div key={plan} className={cn('rounded-2xl border bg-card p-6', plan === 'pro' && 'border-primary/40')}>
            <h2 className="text-lg font-semibold">{t(`${BASE}.plans.${plan}.title`)}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              {(t(`${BASE}.plans.${plan}.items`, { returnObjects: true }) as string[]).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <p className="text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.disclaimer`)}</p>
    </div>
  )
}

const TABS = ['search', 'favorites', 'history'] as const

function Finder({ userId }: { userId: string | null }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<(typeof TABS)[number]>('search')
  const [result, setResult] = useState<JournalSearch | null>(null)
  const results = useRef<HTMLDivElement>(null)
  const owner = userId ?? ''
  const isSignedIn = userId !== null

  const status = useQuery({
    queryKey: journalFinderKeys.status(owner),
    queryFn: journalFinderApi.status,
    enabled: isSignedIn,
  })
  const favorites = useQuery({
    queryKey: journalFinderKeys.favorites(owner),
    queryFn: journalFinderApi.favorites,
    enabled: isSignedIn,
  })
  const favoriteIds = new Set(favorites.data?.map(({ id }) => id))

  const show = (search: JournalSearch) => {
    setResult(search)
    setTab('search')
    requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const search = useMutation({
    mutationFn: (input: SearchInput) => journalFinderApi.search(input),
    onMutate: () => setResult(null),
    onSuccess: show,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: journalFinderKeys.status(owner) })
      void queryClient.invalidateQueries({ queryKey: journalFinderKeys.history(owner) })
    },
  })
  const open = useMutation({
    mutationFn: journalFinderApi.byId,
    onSuccess: show,
    onError: () => toast.error(t(`${BASE}.history.openFailed`)),
  })
  const favorite = useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      journalFinderApi.setFavorite(id, isFavorite),
    onError: (error) =>
      toast.error(
        t(
          extractApiError(error)?.message === 'JOURNAL_FAVORITES_FULL'
            ? `${BASE}.favorites.full`
            : `${BASE}.favorites.failed`,
        ),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: journalFinderKeys.favorites(owner) }),
  })
  const onFavorite = (id: string, isFavorite: boolean) => favorite.mutate({ id, isFavorite })
  const errorCode = search.error ? (extractApiError(search.error)?.message ?? '') : null

  return (
    <div className="flex flex-col gap-8">
      {isSignedIn && (
        <div role="tablist" className="grid w-full max-w-xl grid-cols-3 gap-1 rounded-lg border p-1">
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
      )}

      <div className={cn('flex flex-col gap-10', tab !== 'search' && 'hidden')}>
        <SearchForm
          key={open.data?.id ?? 'new'}
          path={PATH}
          isSignedIn={isSignedIn}
          status={status.data}
          initial={open.data?.input ?? null}
          isSearching={search.isPending}
          error={errorCode === null ? null : (ERRORS[errorCode] ?? 'other')}
          onSearch={(input) => search.mutate(input)}
        />
        <div ref={results} className="scroll-mt-24">
          {result && <SearchResults key={result.id} search={result} favorites={favoriteIds} onFavorite={onFavorite} />}
        </div>
      </div>

      {tab === 'favorites' && (
        <section className="flex flex-col gap-4">
          {favorites.isLoading && <Skeleton className="h-48 rounded-2xl" />}
          {favorites.isError && <p className="text-sm text-destructive">{t(`${BASE}.favorites.loadFailed`)}</p>}
          {favorites.data?.length === 0 && (
            <p className="rounded-2xl border bg-card p-6 text-sm">{t(`${BASE}.favorites.empty`)}</p>
          )}
          {favorites.data?.map((journal) => (
            <JournalCard
              key={journal.id}
              journal={journal}
              isFavorite
              onFavorite={(isFavorite) => onFavorite(journal.id, isFavorite)}
            />
          ))}
        </section>
      )}
      {tab === 'history' && <History owner={owner} isOpening={open.isPending} onOpen={(id) => open.mutate(id)} />}
    </div>
  )
}

function History({ owner, isOpening, onOpen }: { owner: string; isOpening: boolean; onOpen: (id: string) => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const queryKey = journalFinderKeys.history(owner)
  const { data, isLoading, isError } = useQuery({ queryKey, queryFn: journalFinderApi.history })
  const remove = useMutation({
    mutationFn: journalFinderApi.remove,
    onError: () => toast.error(t(`${BASE}.history.removeFailed`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })

  if (isLoading) return <Skeleton className="h-48 rounded-2xl" />
  if (isError) return <p className="text-sm text-destructive">{t(`${BASE}.history.loadFailed`)}</p>
  if (!data?.length) return <p className="rounded-2xl border bg-card p-6 text-sm">{t(`${BASE}.history.empty`)}</p>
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
              aria-label={t(`${BASE}.history.remove`)}
              disabled={remove.isPending}
              onClick={() => remove.mutate(id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">{t(`${BASE}.history.note`)}</p>
    </div>
  )
}
