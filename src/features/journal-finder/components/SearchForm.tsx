import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader2, Search } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import {
  APC_OPTIONS,
  ORIGINS,
  PUBLICATION_TYPES,
  QUARTILES,
  RESEARCH_FIELDS,
  type FinderStatus,
  type SearchInput,
} from '../types'

const BASE = 'research.journalFinder.form'
/** Limits of the API (search-journals.dto.ts). */
const MIN_ABSTRACT = 40
const MAX_ABSTRACT = 5_000

interface Props {
  path: string
  isSignedIn: boolean
  status: FinderStatus | undefined
  /** A search from the history, to run again or change. */
  initial: SearchInput | null
  isSearching: boolean
  error: string | null
  onSearch: (input: SearchInput) => void
}

export function SearchForm({ path, isSignedIn, status, initial, isSearching, error, onSearch }: Props) {
  const { t, i18n } = useTranslation()
  const [input, setInput] = useState<Omit<SearchInput, 'language' | 'maxWeeks'>>({
    title: initial?.title ?? '',
    abstract: initial?.abstract ?? '',
    keywords: initial?.keywords ?? '',
    field: initial?.field ?? 'social',
    quartiles: initial?.quartiles ?? [],
    publicationType: initial?.publicationType ?? 'both',
    apc: initial?.apc ?? 'any',
    origin: initial?.origin ?? 'any',
  })
  const [maxWeeks, setMaxWeeks] = useState(initial?.maxWeeks ? String(initial.maxWeeks) : '')
  const [consent, setConsent] = useState(false)
  const [isShort, setIsShort] = useState(false)
  const set = (change: Partial<typeof input>) => setInput((current) => ({ ...current, ...change }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const abstract = input.abstract.trim()
    setIsShort(abstract.length < MIN_ABSTRACT)
    if (abstract.length < MIN_ABSTRACT) return
    const weeks = Number(maxWeeks)
    onSearch({
      ...input,
      abstract,
      title: input.title?.trim() || undefined,
      keywords: input.keywords?.trim() || undefined,
      maxWeeks: weeks >= 1 && weeks <= 104 ? weeks : undefined,
      language: i18n.language === 'ru' ? 'ru' : 'kk',
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
      <Field id="jf-title" label={t(`${BASE}.title`)} hint={t(`${BASE}.optional`)}>
        <Input
          id="jf-title"
          value={input.title}
          maxLength={300}
          placeholder={t(`${BASE}.titlePlaceholder`)}
          onChange={(event) => set({ title: event.target.value })}
          className="h-10"
        />
      </Field>
      <Field id="jf-abstract" label={t(`${BASE}.abstract`)}>
        <Textarea
          id="jf-abstract"
          value={input.abstract}
          maxLength={MAX_ABSTRACT}
          placeholder={t(`${BASE}.abstractPlaceholder`)}
          onChange={(event) => set({ abstract: event.target.value })}
          aria-invalid={isShort}
          className="max-h-96 min-h-36"
        />
        {isShort && (
          <p role="alert" className="text-sm text-destructive">
            {t(`${BASE}.abstractShort`)}
          </p>
        )}
      </Field>
      <Field id="jf-keywords" label={t(`${BASE}.keywords`)} hint={t(`${BASE}.optional`)}>
        <Input
          id="jf-keywords"
          value={input.keywords}
          maxLength={300}
          placeholder={t(`${BASE}.keywordsPlaceholder`)}
          onChange={(event) => set({ keywords: event.target.value })}
          className="h-10"
        />
      </Field>

      <Choice
        label={t(`${BASE}.field`)}
        options={RESEARCH_FIELDS.map((field) => ({ value: field, text: t(`${BASE}.fields.${field}`) }))}
        isChosen={(field) => input.field === field}
        onToggle={(field) => set({ field })}
      />

      <div className="grid gap-6 border-t pt-6 md:grid-cols-2">
        <div>
          <Choice
            label={t(`${BASE}.quartile`)}
            options={[
              { value: 'all' as const, text: t(`${BASE}.allQuartiles`) },
              ...QUARTILES.map((quartile) => ({ value: quartile, text: quartile })),
            ]}
            isDisabled={isSignedIn && status?.metrics === null}
            isChosen={(value) => (value === 'all' ? input.quartiles.length === 0 : input.quartiles.includes(value))}
            onToggle={(value) =>
              set({
                quartiles:
                  value === 'all'
                    ? []
                    : input.quartiles.includes(value)
                      ? input.quartiles.filter((item) => item !== value)
                      : [...input.quartiles, value],
              })
            }
          />
          {isSignedIn && status?.metrics === null && (
            <p className="mt-2 text-xs text-muted-foreground">{t(`${BASE}.noQuartiles`)}</p>
          )}
        </div>
        <Choice
          label={t(`${BASE}.publicationType`)}
          options={PUBLICATION_TYPES.map((type) => ({ value: type, text: t(`${BASE}.publicationTypes.${type}`) }))}
          isChosen={(type) => input.publicationType === type}
          onToggle={(publicationType) => set({ publicationType })}
        />
        <Choice
          label={t(`${BASE}.apc`)}
          options={APC_OPTIONS.map((option) => ({ value: option, text: t(`${BASE}.apcOptions.${option}`) }))}
          isChosen={(option) => input.apc === option}
          onToggle={(apc) => set({ apc })}
        />
        <Choice
          label={t(`${BASE}.origin`)}
          options={ORIGINS.map((origin) => ({ value: origin, text: t(`${BASE}.origins.${origin}`) }))}
          isChosen={(origin) => input.origin === origin}
          onToggle={(origin) => set({ origin })}
        />
        <Field id="jf-weeks" label={t(`${BASE}.weeks`)} hint={t(`${BASE}.optional`)}>
          <Input
            id="jf-weeks"
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            placeholder="12"
            value={maxWeeks}
            onChange={(event) => setMaxWeeks(event.target.value.replace(/\D/g, ''))}
            className="h-10 max-w-32"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.weeksHint`)}</p>
        </Field>
      </div>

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
              disabled={!consent || isSearching || status?.remaining === 0}
              className="shrink-0 gap-2"
            >
              {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {t(isSearching ? `${BASE}.searching` : `${BASE}.submit`)}
            </Button>
            {status && (
              <p className="text-sm text-muted-foreground">
                {status.remaining === null
                  ? t(`${BASE}.unlimited`)
                  : t(`${BASE}.remaining`, { remaining: status.remaining, limit: status.limit ?? 0 })}
              </p>
            )}
          </div>
          {isSearching && <p className="text-sm text-muted-foreground">{t(`${BASE}.searchingHint`)}</p>}
          {error && !isSearching && (
            <p role="alert" className="text-sm text-destructive">
              {t(`${BASE}.errors.${error}`)}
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

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {hint && <span className="ml-1.5 font-normal text-muted-foreground">({hint})</span>}
      </label>
      {children}
    </div>
  )
}

function Choice<T extends string>({
  label,
  options,
  isDisabled,
  isChosen,
  onToggle,
}: {
  label: string
  options: { value: T; text: string }[]
  isDisabled?: boolean
  isChosen: (value: T) => boolean
  onToggle: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(({ value, text }) => (
          <button
            key={value}
            type="button"
            disabled={isDisabled}
            aria-pressed={isChosen(value)}
            onClick={() => onToggle(value)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm transition-colors disabled:opacity-50',
              isChosen(value) ? 'border-primary bg-primary/10 font-medium text-primary' : 'hover:bg-muted',
            )}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}
