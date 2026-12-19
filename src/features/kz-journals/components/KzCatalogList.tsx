import { useDeferredValue, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { KZ_FIELDS, KZ_LISTS, type KzJournal } from '../types'
import { KzJournalCard } from './KzJournalCard'

const BASE = 'research.kzJournals.catalog'
const PAGE = 20
const NO_FILTERS = { text: '', field: '', list: '' }

interface Props {
  journals: KzJournal[]
  favorites: Set<string>
  onFavorite?: (journalId: string, isFavorite: boolean) => void
}

export function KzCatalogList({ journals, favorites, onFavorite }: Props) {
  const { t } = useTranslation()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [limit, setLimit] = useState(PAGE)
  const { field, list } = filters
  const words = fold(useDeferredValue(filters.text)).split(' ').filter(Boolean)
  const set = (change: Partial<typeof filters>) => {
    setFilters({ ...filters, ...change })
    setLimit(PAGE)
  }

  const shown = journals.filter(
    (journal) =>
      // One line of the list has to fit both filters, not two different lines.
      journal.entries.some(
        (entry) => (!field || entry.groups.some((group) => group === field)) && (!list || String(entry.list) === list),
      ) && matchesText(journal, words),
  )

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={filters.text}
            maxLength={100}
            aria-label={t(`${BASE}.search`)}
            placeholder={t(`${BASE}.search`)}
            onChange={(event) => set({ text: event.target.value })}
            className="h-11 pl-9"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label={t(`${BASE}.field`)}
            all={t(`${BASE}.allFields`)}
            value={field}
            options={KZ_FIELDS.map((item) => [item, t(`research.kzJournals.fields.${item}`)])}
            onChange={(value) => set({ field: value })}
          />
          <Select
            label={t(`${BASE}.list`)}
            all={t(`${BASE}.allLists`)}
            value={list}
            options={KZ_LISTS.map((item) => [String(item), t(`research.kzJournals.lists.${item}`)])}
            onChange={(value) => set({ list: value })}
          />
        </div>
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p aria-live="polite">{t(`${BASE}.found`, { total: shown.length })}</p>
          {(filters.text || field || list) && (
            <Button type="button" variant="ghost" size="sm" onClick={() => set(NO_FILTERS)}>
              {t(`${BASE}.reset`)}
            </Button>
          )}
        </div>
      </div>

      {shown.length === 0 && <p className="rounded-2xl border bg-card p-6 text-sm">{t(`${BASE}.nothing`)}</p>}
      {shown.slice(0, limit).map((journal) => (
        <KzJournalCard
          key={journal.id}
          journal={journal}
          isFavorite={favorites.has(journal.id)}
          onFavorite={onFavorite && ((isFavorite) => onFavorite(journal.id, isFavorite))}
        />
      ))}
      {shown.length > limit && (
        <Button type="button" variant="outline" className="self-center" onClick={() => setLimit(limit + PAGE)}>
          {t(`${BASE}.more`, { left: shown.length - limit })}
        </Button>
      )}
    </section>
  )
}

function Select({
  label,
  all,
  value,
  options,
  onChange,
}: {
  label: string
  all: string
  value: string
  options: [value: string, text: string][]
  onChange: (value: string) => void
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm"
    >
      <option value="">{all}</option>
      {options.map(([option, text]) => (
        <option key={option} value={option}>
          {text}
        </option>
      ))}
    </select>
  )
}

/** Kazakh letters count as their Russian look-alikes: not every keyboard has them. */
const LETTERS: Record<string, string> = {
  ә: 'а',
  ғ: 'г',
  қ: 'к',
  ң: 'н',
  ө: 'о',
  ұ: 'у',
  ү: 'у',
  һ: 'х',
  і: 'и',
  ё: 'е',
}

const fold = (text: string) =>
  text
    .toLowerCase()
    .replace(/[әғқңөұүһіё]/g, (letter) => LETTERS[letter])
    .replace(/[^\p{L}\p{N}-]+/gu, ' ')

function matchesText({ title, siteTitle, formerTitle, publisher, issns, entries }: KzJournal, words: string[]) {
  if (words.length === 0) return true
  const all = fold(
    [
      title,
      siteTitle,
      formerTitle,
      publisher.kk,
      publisher.ru,
      ...issns,
      ...entries.flatMap(({ field }) => [field.kk, field.ru]),
    ].join(' '),
  )
  return words.every((word) => all.includes(word))
}
