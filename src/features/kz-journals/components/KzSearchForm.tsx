import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader2, Sparkles } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Choice, Field } from '@/features/journal-finder/components/form-parts'
import { cn } from '@/lib/utils'
import { KZ_FIELDS, KZ_LISTS, type KzSearchInput, type KzStatus } from '../types'

const BASE = 'research.kzJournals.form'
/** Texts that both journal services share. */
const SHARED = 'research.journalFinder.form'
/** Limits of the API (search-kz-journals.dto.ts). */
const MIN_ABSTRACT = 40
const MAX_ABSTRACT = 5_000

interface Props {
  path: string
  isSignedIn: boolean
  status: KzStatus | undefined
  /** A search from the history, to run again or change. */
  initial: KzSearchInput | null
  isSearching: boolean
  /** A key of the translations. */
  error: string | null
  onSearch: (input: KzSearchInput) => void
}

export function KzSearchForm({ path, isSignedIn, status, initial, isSearching, error, onSearch }: Props) {
  const { t, i18n } = useTranslation()
  const [input, setInput] = useState<Omit<KzSearchInput, 'language'>>({
    title: initial?.title ?? '',
    abstract: initial?.abstract ?? '',
    keywords: initial?.keywords ?? '',
    field: initial?.field,
    lists: initial?.lists ?? [],
  })
  const [consent, setConsent] = useState(false)
  const [isShort, setIsShort] = useState(false)
  const set = (change: Partial<typeof input>) => setInput((current) => ({ ...current, ...change }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const abstract = input.abstract.trim()
    setIsShort(abstract.length < MIN_ABSTRACT)
    if (abstract.length < MIN_ABSTRACT) return
    onSearch({
      ...input,
      abstract,
      title: input.title?.trim() || undefined,
      keywords: input.keywords?.trim() || undefined,
      language: i18n.language === 'ru' ? 'ru' : 'kk',
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
      <Field id="kzj-title" label={t(`${SHARED}.title`)} hint={t(`${SHARED}.optional`)}>
        <Input
          id="kzj-title"
          value={input.title}
          maxLength={300}
          placeholder={t(`${SHARED}.titlePlaceholder`)}
          onChange={(event) => set({ title: event.target.value })}
          className="h-10"
        />
      </Field>
      <Field id="kzj-abstract" label={t(`${SHARED}.abstract`)}>
        <Textarea
          id="kzj-abstract"
          value={input.abstract}
          maxLength={MAX_ABSTRACT}
          placeholder={t(`${SHARED}.abstractPlaceholder`)}
          onChange={(event) => set({ abstract: event.target.value })}
          aria-invalid={isShort}
          className="max-h-96 min-h-36"
        />
        {isShort && (
          <p role="alert" className="text-sm text-destructive">
            {t(`${SHARED}.abstractShort`)}
          </p>
        )}
      </Field>
      <Field id="kzj-keywords" label={t(`${SHARED}.keywords`)} hint={t(`${SHARED}.optional`)}>
        <Input
          id="kzj-keywords"
          value={input.keywords}
          maxLength={300}
          placeholder={t(`${BASE}.keywordsPlaceholder`)}
          onChange={(event) => set({ keywords: event.target.value })}
          className="h-10"
        />
      </Field>
      <Choice
        label={t(`${SHARED}.field`)}
        options={[
          { value: 'any' as const, text: t(`${BASE}.any`) },
          ...KZ_FIELDS.map((field) => ({ value: field, text: t(`research.kzJournals.fields.${field}`) })),
        ]}
        isChosen={(value) => value === (input.field ?? 'any')}
        onToggle={(value) => set({ field: value === 'any' ? undefined : value })}
      />
      <Choice
        label={t(`${BASE}.lists`)}
        options={[
          { value: 'any', text: t(`${BASE}.any`) },
          ...KZ_LISTS.map((list) => ({ value: String(list), text: t(`research.kzJournals.lists.${list}`) })),
        ]}
        isChosen={(value) =>
          value === 'any' ? input.lists.length === 0 : input.lists.some((list) => String(list) === value)
        }
        onToggle={(value) =>
          set({
            lists:
              value === 'any' ? [] : KZ_LISTS.filter((list) => (String(list) === value) !== input.lists.includes(list)),
          })
        }
      />

      {isSignedIn ? (
        <div className="flex flex-col gap-4 border-t pt-6">
          <label className="flex max-w-3xl cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-primary"
            />
            {t(`${BASE}.consent`)}
          </label>
          {status?.aiAvailable === false && (
            <p className="rounded-xl border bg-muted/40 px-4 py-3 text-sm">{t(`${BASE}.noAi`)}</p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              type="submit"
              size="lg"
              disabled={!consent || isSearching || status?.remaining === 0 || status?.aiAvailable === false}
              className="shrink-0 gap-2"
            >
              {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {t(isSearching ? `${BASE}.searching` : `${BASE}.submit`)}
            </Button>
            {status && (
              <p className="text-sm text-muted-foreground">
                {status.remaining === null
                  ? t(`${SHARED}.unlimited`)
                  : t(`${SHARED}.remaining`, { remaining: status.remaining, limit: status.limit ?? 0 })}
              </p>
            )}
          </div>
          {isSearching && <p className="text-sm text-muted-foreground">{t(`${BASE}.searchingHint`)}</p>}
          {error && !isSearching && (
            <p role="alert" className="text-sm text-destructive">
              {t(error)}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center">
          <Link to="/auth/login" state={{ from: { pathname: path } }} className={cn(buttonVariants(), 'shrink-0')}>
            {t(`${BASE}.login`)}
          </Link>
          <p className="text-sm text-muted-foreground">{t(`${BASE}.loginHint`)}</p>
        </div>
      )}
    </form>
  )
}
