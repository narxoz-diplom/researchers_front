import { useMemo, useState, type ChangeEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Calculator, Send } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  CONFIDENCE_LEVELS,
  EFFECT_SIZES,
  POWER_LEVELS,
  REFERENCE_MARGINS,
  REFERENCE_POPULATIONS,
  SAMPLE_SIZE_MODES,
  calculateSampleSize,
  parseNumber,
  referenceSampleSize,
  type ConfidenceLevel,
  type PowerLevel,
  type SampleSizeInput,
  type SampleSizeMode,
} from '@/features/research-services/sample-size'
import { RESEARCH_WORK_PATH } from './sections'

const FORMULAS: Record<SampleSizeMode, string> = {
  proportion: 'n₀ = Z² · p(1 − p) / e²',
  mean: 'n₀ = (Z · σ / e)²',
  groups: 'n = 2(Z₁₋α/₂ + Z₁₋β)² / d² + Z₁₋α/₂² / 4',
}

/** Typed values of every field, kept as text so a half-typed number stays in the field. */
interface Fields {
  marginPercent: string
  proportionPercent: string
  margin: string
  standardDeviation: string
  effectSize: string
  population: string
  designEffect: string
  responseRate: string
}

const DEFAULT_FIELDS: Fields = {
  marginPercent: '5',
  proportionPercent: '50',
  margin: '2',
  standardDeviation: '10',
  effectSize: '0.5',
  population: '',
  designEffect: '1',
  responseRate: '100',
}

/** «Іріктеу көлемін есептеу»: a free sample size calculator for surveys and experiments. */
export function SampleSizePage() {
  const { t, i18n } = useTranslation()
  const [mode, setMode] = useState<SampleSizeMode>('proportion')
  const [confidence, setConfidence] = useState<ConfidenceLevel>(95)
  const [power, setPower] = useState<PowerLevel>(80)
  const [fields, setFields] = useState<Fields>(DEFAULT_FIELDS)

  const formatNumber = useMemo(
    () => new Intl.NumberFormat(i18n.language === 'kk' ? 'kk-KZ' : 'ru-RU').format,
    [i18n.language],
  )

  const result = useMemo(() => {
    const adjustments = {
      population: mode === 'groups' ? undefined : parseNumber(fields.population),
      designEffect: parseNumber(fields.designEffect) ?? 1,
      responseRate: parseNumber(fields.responseRate) ?? 100,
    }
    const number = (value: string) => parseNumber(value) ?? Number.NaN
    const input: SampleSizeInput =
      mode === 'proportion'
        ? {
            mode,
            confidence,
            marginPercent: number(fields.marginPercent),
            proportionPercent: number(fields.proportionPercent),
            ...adjustments,
          }
        : mode === 'mean'
          ? {
              mode,
              confidence,
              margin: number(fields.margin),
              standardDeviation: number(fields.standardDeviation),
              ...adjustments,
            }
          : { mode, confidence, power, effectSize: number(fields.effectSize), ...adjustments }
    return { result: calculateSampleSize(input), adjustments }
  }, [mode, confidence, power, fields])

  const field = (name: keyof Fields) => ({
    value: fields[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      setFields((current) => ({ ...current, [name]: event.target.value })),
  })

  const base = 'research.sampleSize'
  const { result: sample, adjustments } = result
  const unit = t(`${base}.result.unit`)

  return (
    <div className="flex flex-col gap-12 pb-16">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-primary">
            <Calculator className="h-3.5 w-3.5" />
            {t(`${base}.badge`)}
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">{t(`${base}.title`)}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{t(`${base}.subtitle`)}</p>
        </div>
      </section>

      <section className="grid gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
        <div className="flex flex-col gap-6">
          <div>
            <p className="text-sm font-semibold">{t(`${base}.modeLabel`)}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {SAMPLE_SIZE_MODES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMode(item)}
                  aria-pressed={mode === item}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-left transition-colors',
                    mode === item ? 'border-primary bg-primary/10' : 'hover:bg-muted',
                  )}
                >
                  <span className="block text-sm font-semibold">{t(`${base}.modes.${item}.title`)}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{t(`${base}.modes.${item}.hint`)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <ChoiceField
              label={t(mode === 'groups' ? `${base}.fields.alpha` : `${base}.fields.confidence`)}
              hint={t(mode === 'groups' ? `${base}.hints.alpha` : `${base}.hints.confidence`)}
              options={CONFIDENCE_LEVELS.map((level) => ({
                value: level,
                label: mode === 'groups' ? `α = ${((100 - level) / 100).toFixed(2)}` : `${level}%`,
              }))}
              value={confidence}
              onChange={setConfidence}
            />

            {mode === 'groups' && (
              <ChoiceField
                label={t(`${base}.fields.power`)}
                hint={t(`${base}.hints.power`)}
                options={POWER_LEVELS.map((level) => ({ value: level, label: `${level}%` }))}
                value={power}
                onChange={setPower}
              />
            )}

            {mode === 'proportion' && (
              <>
                <NumberField
                  id="margin-percent"
                  label={t(`${base}.fields.marginPercent`)}
                  hint={t(`${base}.hints.marginPercent`)}
                  suffix="%"
                  {...field('marginPercent')}
                />
                <NumberField
                  id="proportion"
                  label={t(`${base}.fields.proportion`)}
                  hint={t(`${base}.hints.proportion`)}
                  suffix="%"
                  {...field('proportionPercent')}
                />
              </>
            )}

            {mode === 'mean' && (
              <>
                <NumberField
                  id="margin"
                  label={t(`${base}.fields.margin`)}
                  hint={t(`${base}.hints.margin`)}
                  {...field('margin')}
                />
                <NumberField
                  id="standard-deviation"
                  label={t(`${base}.fields.standardDeviation`)}
                  hint={t(`${base}.hints.standardDeviation`)}
                  {...field('standardDeviation')}
                />
              </>
            )}

            {mode === 'groups' && (
              <div className="flex flex-col gap-2 sm:col-span-2">
                <NumberField
                  id="effect-size"
                  label={t(`${base}.fields.effectSize`)}
                  hint={t(`${base}.hints.effectSize`)}
                  {...field('effectSize')}
                />
                <div className="flex flex-wrap gap-2">
                  {Object.entries(EFFECT_SIZES).map(([size, value]) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setFields((current) => ({ ...current, effectSize: String(value) }))}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        parseNumber(fields.effectSize) === value
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {t(`${base}.effectSizes.${size}`)} · d = {value}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t pt-5">
            <p className="text-sm font-semibold">{t(`${base}.adjustmentsTitle`)}</p>
            <div className="mt-3 grid gap-5 sm:grid-cols-2">
              {mode !== 'groups' && (
                <NumberField
                  id="population"
                  label={t(`${base}.fields.population`)}
                  hint={t(`${base}.hints.population`)}
                  placeholder={t(`${base}.populationPlaceholder`)}
                  {...field('population')}
                />
              )}
              <NumberField
                id="design-effect"
                label={t(`${base}.fields.designEffect`)}
                hint={t(`${base}.hints.designEffect`)}
                {...field('designEffect')}
              />
              <NumberField
                id="response-rate"
                label={t(`${base}.fields.responseRate`)}
                hint={t(`${base}.hints.responseRate`)}
                suffix="%"
                {...field('responseRate')}
              />
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-5 rounded-2xl bg-primary/5 p-5 sm:p-6 lg:sticky lg:top-24 lg:self-start">
          <p className="text-sm font-semibold text-muted-foreground">
            {t(mode === 'groups' ? `${base}.result.perGroup` : `${base}.result.required`)}
          </p>
          {sample ? (
            <>
              <p className="-mt-3 text-5xl font-bold tracking-tight text-primary sm:text-6xl" aria-live="polite">
                {formatNumber(sample.required)}
                <span className="ml-2 text-base font-medium text-muted-foreground">{unit}</span>
              </p>
              <dl className="flex flex-col gap-2 text-sm">
                <ResultRow label={t(`${base}.result.base`)} value={formatNumber(sample.base)} />
                {mode !== 'groups' && adjustments.population !== undefined && (
                  <ResultRow label={t(`${base}.result.corrected`)} value={formatNumber(sample.corrected)} />
                )}
                {adjustments.designEffect > 1 && (
                  <ResultRow label={t(`${base}.result.withDesign`)} value={formatNumber(sample.required)} />
                )}
                {mode === 'groups' && (
                  <ResultRow label={t(`${base}.result.total`)} value={formatNumber(sample.total)} strong />
                )}
                {adjustments.responseRate < 100 && (
                  <ResultRow label={t(`${base}.result.toApproach`)} value={formatNumber(sample.toApproach)} strong />
                )}
              </dl>
            </>
          ) : (
            <p className="text-sm text-destructive">{t(`${base}.result.invalid`)}</p>
          )}
          <div className="rounded-xl border bg-background/70 px-4 py-3">
            <p className="text-xs text-muted-foreground">{t(`${base}.result.formula`)}</p>
            <p className="mt-1 font-mono text-sm">{FORMULAS[mode]}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t(`${base}.formulaNotes.${mode}`)}</p>
          </div>
        </aside>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        {(['confidence', 'margin', 'proportion'] as const).map((tip) => (
          <div key={tip} className="rounded-2xl border bg-card p-6">
            <h2 className="font-semibold">{t(`${base}.tips.${tip}.title`)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(`${base}.tips.${tip}.text`)}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(`${base}.tableTitle`)}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t(`${base}.tableSubtitle`)}</p>
        <div className="mt-5 overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[420px] text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-3 font-semibold">{t(`${base}.tablePopulation`)}</th>
                {REFERENCE_MARGINS.map((margin) => (
                  <th key={margin} className="px-4 py-3 text-right font-semibold">
                    ±{margin}%
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {REFERENCE_POPULATIONS.map((population) => (
                <tr key={population} className="border-t">
                  <td className="px-4 py-2.5 font-medium">{formatNumber(population)}</td>
                  {REFERENCE_MARGINS.map((margin) => (
                    <td key={margin} className="px-4 py-2.5 text-right tabular-nums">
                      {formatNumber(referenceSampleSize(population, margin))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border bg-muted/40 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{t(`${base}.ctaTitle`)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t(`${base}.ctaText`)}</p>
        </div>
        <Link
          to={`${RESEARCH_WORK_PATH}?service=survey#research-request-form`}
          className={cn(buttonVariants(), 'shrink-0 gap-2')}
        >
          <Send className="h-4 w-4" />
          {t(`${base}.ctaButton`)}
        </Link>
      </section>
    </div>
  )
}

function FieldShell({ id, label, hint, children }: { id?: string; label: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </div>
  )
}

function NumberField({
  id,
  label,
  hint,
  suffix,
  placeholder,
  value,
  onChange,
}: {
  id: string
  label: string
  hint: string
  suffix?: string
  placeholder?: string
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}) {
  const parsed = parseNumber(value)
  return (
    <FieldShell id={id} label={label} hint={hint}>
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-invalid={parsed !== undefined && !(parsed > 0)}
          className={cn('h-10', suffix && 'pr-8')}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  )
}

function ChoiceField<T extends number>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string
  hint: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <FieldShell label={label} hint={hint}>
      <div role="group" aria-label={label} className="grid grid-cols-3 gap-1 rounded-lg border p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
            className={cn(
              'rounded-md px-2 py-1.5 text-sm font-medium transition-colors',
              value === option.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </FieldShell>
  )
}

function ResultRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-primary/10 pb-2 last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('tabular-nums', strong ? 'font-bold' : 'font-semibold')}>{value}</dd>
    </div>
  )
}
