import { useRef, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookMarked } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { SearchHistory } from '@/features/journal-finder/components/SearchHistory'
import { formatDate } from '@/features/journal-finder/useJournalText'
import { kzJournalsApi, kzJournalsKeys } from '@/features/kz-journals/api'
import { KzCatalogList } from '@/features/kz-journals/components/KzCatalogList'
import { KzJournalCard } from '@/features/kz-journals/components/KzJournalCard'
import { KzSearchForm } from '@/features/kz-journals/components/KzSearchForm'
import { KzSearchResults } from '@/features/kz-journals/components/KzSearchResults'
import type { KzSearch, KzSearchInput } from '@/features/kz-journals/types'
import { cn } from '@/lib/utils'
import { extractApiError } from '@/shared/api/axios'

const BASE = 'research.kzJournals'
/** Texts that both journal services share. */
const SHARED = 'research.journalFinder'
const PATH = '/research-services/kz-journals'

/** Only in Kazakh: the article has no Russian version, so the Russian text has no link. */
const COMMITTEE_URL =
  'https://kk.wikipedia.org/wiki/%D2%9A%D0%B0%D0%B7%D0%B0%D2%9B%D1%81%D1%82%D0%B0%D0%BD_%D0%A0%D0%B5%D1%81%D0%BF%D1%83%D0%B1%D0%BB%D0%B8%D0%BA%D0%B0%D1%81%D1%8B_%D2%92%D1%8B%D0%BB%D1%8B%D0%BC_%D0%B6%D3%99%D0%BD%D0%B5_%D0%B6%D0%BE%D2%93%D0%B0%D1%80%D1%8B_%D0%B1%D1%96%D0%BB%D1%96%D0%BC_%D0%BC%D0%B8%D0%BD%D0%B8%D1%81%D1%82%D1%80%D0%BB%D1%96%D0%B3%D1%96%D0%BD%D1%96%D2%A3_%D2%92%D1%8B%D0%BB%D1%8B%D0%BC_%D0%B6%D3%99%D0%BD%D0%B5_%D0%B6%D0%BE%D2%93%D0%B0%D1%80%D1%8B_%D0%B1%D1%96%D0%BB%D1%96%D0%BC_%D1%81%D0%B0%D0%BB%D0%B0%D1%81%D1%8B%D0%BD%D0%B4%D0%B0%D2%93%D1%8B_%D1%81%D0%B0%D0%BF%D0%B0%D0%BD%D1%8B_%D2%9B%D0%B0%D0%BC%D1%82%D0%B0%D0%BC%D0%B0%D1%81%D1%8B%D0%B7_%D0%B5%D1%82%D1%83_%D0%BA%D0%BE%D0%BC%D0%B8%D1%82%D0%B5%D1%82%D1%96'

const ERRORS: Record<string, string> = {
  JOURNAL_SEARCH_LIMIT_EXCEEDED: `${SHARED}.form.errors.limit`,
  JOURNAL_SEARCH_UNAVAILABLE: `${BASE}.form.unavailable`,
}

const useCatalog = () =>
  useQuery({ queryKey: kzJournalsKeys.catalog, queryFn: kzJournalsApi.catalog, staleTime: 3_600_000 })

/** «Қазақстан журналдары»: the official list of journals with direct links to their sites. */
export function KzJournalsPage() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const { data } = useCatalog()

  return (
    <div className="flex flex-col gap-10 pb-16">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-primary">
            <BookMarked className="h-3.5 w-3.5 shrink-0" />
            {t(`${BASE}.badge`)}
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">{t(`${BASE}.title`)}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            <Trans
              t={t}
              i18nKey={`${BASE}.subtitle`}
              components={{
                committee: (
                  <a
                    href={COMMITTEE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4 hover:text-primary"
                  />
                ),
              }}
            />
          </p>
        </div>
      </section>
      {/* Another account starts from a clean page. */}
      <Journals key={user?.id ?? 'guest'} userId={user?.id ?? null} />
      <section className="grid gap-5 md:grid-cols-2">
        {(['about', 'plans'] as const).map((block) => (
          <div key={block} className="rounded-2xl border bg-card p-6">
            <h2 className="text-lg font-semibold">{t(`${BASE}.${block}.title`)}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              {(t(`${BASE}.${block}.items`, { returnObjects: true }) as string[]).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <div className="flex flex-col gap-2 text-xs leading-relaxed text-muted-foreground">
        {data && (
          <p>
            {t(`${BASE}.source`, {
              date: formatDate(data.listDate),
              checked: formatDate(data.linksCheckedAt),
            })}
          </p>
        )}
        <p>{t(`${BASE}.disclaimer`)}</p>
      </div>
    </div>
  )
}

const TABS = ['catalog', 'search', 'favorites', 'history'] as const

function Journals({ userId }: { userId: string | null }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<(typeof TABS)[number]>('catalog')
  const [result, setResult] = useState<KzSearch | null>(null)
  const results = useRef<HTMLDivElement>(null)
  const owner = userId ?? ''
  const isSignedIn = userId !== null

  const catalog = useCatalog()
  const status = useQuery({
    queryKey: kzJournalsKeys.status(owner),
    queryFn: kzJournalsApi.status,
    enabled: isSignedIn,
  })
  const favorites = useQuery({
    queryKey: kzJournalsKeys.favorites(owner),
    queryFn: kzJournalsApi.favorites,
    enabled: isSignedIn,
  })
  const favoriteIds = new Set(favorites.data)

  const show = (search: KzSearch) => {
    setResult(search)
    setTab('search')
    requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const search = useMutation({
    mutationFn: (input: KzSearchInput) => kzJournalsApi.search(input),
    onMutate: () => setResult(null),
    onSuccess: show,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: kzJournalsKeys.status(owner) })
      void queryClient.invalidateQueries({ queryKey: kzJournalsKeys.history(owner) })
    },
  })
  const open = useMutation({
    mutationFn: kzJournalsApi.byId,
    onSuccess: show,
    onError: () => toast.error(t(`${SHARED}.history.openFailed`)),
  })
  const favorite = useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) => kzJournalsApi.setFavorite(id, isFavorite),
    onError: (error) =>
      toast.error(
        t(
          extractApiError(error)?.message === 'JOURNAL_FAVORITES_FULL'
            ? `${SHARED}.favorites.full`
            : `${SHARED}.favorites.failed`,
        ),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: kzJournalsKeys.favorites(owner) }),
  })
  const onFavorite = (id: string, isFavorite: boolean) => favorite.mutate({ id, isFavorite })
  const errorCode = search.error ? (extractApiError(search.error)?.message ?? '') : null

  return (
    <div className="flex flex-col gap-8">
      <div
        role="tablist"
        className={cn('grid w-full max-w-2xl grid-cols-2 gap-1 rounded-lg border p-1', isSignedIn && 'sm:grid-cols-4')}
      >
        {(isSignedIn ? TABS : TABS.slice(0, 2)).map((item) => (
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

      {(tab === 'catalog' || tab === 'favorites') &&
        !catalog.data &&
        (catalog.isError ? (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-6 text-sm">
            <p>{t(`${BASE}.catalog.loadFailed`)}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void catalog.refetch()}>
              {t(`${BASE}.catalog.retry`)}
            </Button>
          </div>
        ) : (
          <Skeleton className="h-96 rounded-2xl" />
        ))}

      {/* Hidden, not removed: the filters and the typed text stay when the tab changes. */}
      <div className={cn(tab !== 'catalog' && 'hidden')}>
        {catalog.data && (
          <KzCatalogList
            journals={catalog.data.journals}
            favorites={favoriteIds}
            onFavorite={isSignedIn ? onFavorite : undefined}
          />
        )}
      </div>

      <div className={cn('flex flex-col gap-10', tab !== 'search' && 'hidden')}>
        <KzSearchForm
          key={open.data?.id ?? 'new'}
          path={PATH}
          isSignedIn={isSignedIn}
          status={status.data}
          initial={open.data?.input ?? null}
          isSearching={search.isPending}
          error={errorCode === null ? null : (ERRORS[errorCode] ?? `${SHARED}.form.errors.other`)}
          onSearch={(input) => search.mutate(input)}
        />
        <div ref={results} className="scroll-mt-24">
          {result && <KzSearchResults search={result} favorites={favoriteIds} onFavorite={onFavorite} />}
        </div>
      </div>

      {tab === 'favorites' && (
        <section className="flex flex-col gap-4">
          {favorites.isError && <p className="text-sm text-destructive">{t(`${SHARED}.favorites.loadFailed`)}</p>}
          {favorites.data?.length === 0 && (
            <p className="rounded-2xl border bg-card p-6 text-sm">{t(`${BASE}.favoritesEmpty`)}</p>
          )}
          {catalog.data?.journals
            .filter(({ id }) => favoriteIds.has(id))
            .map((journal) => (
              <KzJournalCard
                key={journal.id}
                journal={journal}
                isFavorite
                onFavorite={(isFavorite) => onFavorite(journal.id, isFavorite)}
              />
            ))}
        </section>
      )}
      {tab === 'history' && (
        <SearchHistory
          queryKey={kzJournalsKeys.history(owner)}
          load={kzJournalsApi.history}
          remove={kzJournalsApi.remove}
          isOpening={open.isPending}
          onOpen={(id) => open.mutate(id)}
        />
      )}
    </div>
  )
}
