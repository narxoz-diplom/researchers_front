import { type ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Choice, Field } from '@/features/journal-finder/components/form-parts'
import { cn } from '@/lib/utils'
import { STEP_OPS, fits, listOf, type Block, type FieldSpec, type Moderation, type Path, type Step } from '../kinds'
import type { LabColumn, Params } from '../types'
import { LAB, useLabText } from '../useLabText'

const BASE = `${LAB}.form`
const selectClass =
  'h-9 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

interface Props {
  field: FieldSpec
  kind: string
  params: Params
  columns: LabColumn[]
  onChange: (change: Params) => void
}

export function FieldInput({ field, kind, params, columns, onChange }: Props) {
  const { t } = useLabText()
  const id = `lab-${'name' in field ? field.name : field.type}`
  /** Some fields have a name of their own in a certain analysis. */
  const label = (name: string) => t([`${BASE}.fields.${kind}_${name}`, `${BASE}.fields.${name}`])

  switch (field.type) {
    case 'columns':
      return (
        <ColumnPicker
          label={label('columns')}
          columns={columns.filter((column) => fits(column, field.only))}
          value={listOf<string>(params.columns)}
          max={field.max}
          onChange={(value) => onChange({ columns: value })}
        />
      )
    case 'column':
      return (
        <Field id={id} label={label(field.name)} hint={field.isOptional ? t(`${BASE}.optional`) : undefined}>
          <ColumnSelect
            id={id}
            columns={columns.filter((column) => fits(column, field.only))}
            value={String(params[field.name] ?? '')}
            onChange={(value) => onChange({ [field.name]: value || undefined })}
          />
        </Field>
      )
    case 'choice':
      return (
        <Choice
          label={label(field.name)}
          options={field.options.map((value) => ({ value, text: t(`${BASE}.options.${value}`) }))}
          isChosen={(value) => params[field.name] === value}
          onToggle={(value) => onChange({ [field.name]: value })}
        />
      )
    case 'number':
      return (
        <Field id={id} label={label(field.name)} hint={field.isOptional ? t(`${BASE}.auto`) : undefined}>
          <Input
            id={id}
            type="number"
            step="any"
            min={field.name === 'count' ? 1 : undefined}
            value={typeof params[field.name] === 'number' ? String(params[field.name]) : ''}
            onChange={(event) =>
              onChange({ [field.name]: event.target.value === '' ? undefined : Number(event.target.value) })
            }
            className="h-9 max-w-40"
          />
        </Field>
      )
    case 'text':
      return (
        <Field id={id} label={label(field.name)} hint={t(`${BASE}.optional`)}>
          <Textarea
            id={id}
            maxLength={1000}
            value={String(params[field.name] ?? '')}
            onChange={(event) => onChange({ [field.name]: event.target.value })}
          />
        </Field>
      )
    case 'code':
      return (
        <Field id={id} label={t(`${BASE}.code`, { language: field.language === 'r' ? 'R' : 'Python' })}>
          <Textarea
            id={id}
            spellCheck={false}
            maxLength={50_000}
            value={String(params.code ?? '')}
            onChange={(event) => onChange({ code: event.target.value })}
            className="max-h-96 min-h-48 font-mono text-sm"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.codeHint.${field.language}`)}</p>
        </Field>
      )
    case 'blocks':
      return (
        <BlocksInput
          hasMode={field.hasMode}
          columns={columns.filter((column) => fits(column, 'numeric'))}
          value={listOf<Block>(params[field.name])}
          onChange={(value) => onChange({ [field.name]: value })}
        />
      )
    case 'paths':
      return <PathsInput params={params} onChange={onChange} />
    case 'steps':
      return (
        <StepsInput columns={columns} value={listOf<Step>(params.steps)} onChange={(steps) => onChange({ steps })} />
      )
  }
}

function ColumnSelect({
  id,
  columns,
  value,
  onChange,
}: {
  id: string
  columns: LabColumn[]
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useLabText()
  return (
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={selectClass}>
      <option value="">{t(`${BASE}.${columns.length ? 'choose' : 'noColumns'}`)}</option>
      {columns.map(({ name, label }) => (
        <option key={name} value={name}>
          {label ? `${name} — ${label}` : name}
        </option>
      ))}
    </select>
  )
}

function ColumnPicker({
  label,
  columns,
  value,
  max,
  onChange,
}: {
  label: string
  columns: LabColumn[]
  value: string[]
  max?: number
  onChange: (value: string[]) => void
}) {
  const { t } = useLabText()
  const isAll = value.length === columns.length
  return (
    <div role="group" aria-label={label}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold">{label}</p>
        {!max && columns.length > 1 && (
          <button
            type="button"
            className="text-xs font-medium text-primary hover:underline"
            onClick={() => onChange(isAll ? [] : columns.map(({ name }) => name))}
          >
            {t(`${BASE}.${isAll ? 'none' : 'all'}`)}
          </button>
        )}
      </div>
      {columns.length === 0 && <p className="mt-2 text-sm text-muted-foreground">{t(`${BASE}.noColumns`)}</p>}
      <div className="mt-2 flex max-h-56 flex-wrap gap-2 overflow-y-auto">
        {columns.map(({ name, label: title }) => {
          const isChosen = value.includes(name)
          return (
            <button
              key={name}
              type="button"
              title={title || undefined}
              aria-pressed={isChosen}
              disabled={!isChosen && max !== undefined && value.length >= max}
              onClick={() => onChange(isChosen ? value.filter((item) => item !== name) : [...value, name])}
              className={cn(
                'max-w-full truncate rounded-lg border px-2.5 py-1 text-sm transition-colors disabled:opacity-50',
                isChosen ? 'border-primary bg-primary/10 font-medium text-primary' : 'hover:bg-muted',
              )}
            >
              {name}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Constructs of PLS-SEM or factors of CFA: a name and its indicators. */
function BlocksInput({
  hasMode,
  columns,
  value,
  onChange,
}: {
  hasMode: boolean
  columns: LabColumn[]
  value: Block[]
  onChange: (value: Block[]) => void
}) {
  const { t } = useLabText()
  const blocks: Block[] = value.length ? value : [{ name: '', items: [], mode: 'A' }]
  const change = (index: number, part: Partial<Block>) =>
    onChange(blocks.map((block, i) => (i === index ? { ...block, ...part } : block)))

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">{t(`${BASE}.${hasMode ? 'constructs' : 'factors'}`)}</p>
      {blocks.map((block, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-xl border p-3">
          <div className="flex items-center gap-2">
            <Input
              value={block.name}
              maxLength={60}
              aria-label={t(`${BASE}.blockName`)}
              placeholder={t(`${BASE}.blockName`)}
              onChange={(event) => change(index, { name: event.target.value })}
              className="h-9"
            />
            {hasMode && (
              <select
                value={block.mode ?? 'A'}
                aria-label={t(`${BASE}.mode`)}
                onChange={(event) => change(index, { mode: event.target.value as 'A' | 'B' })}
                className={cn(selectClass, 'max-w-40')}
              >
                <option value="A">{t(`${BASE}.modeA`)}</option>
                <option value="B">{t(`${BASE}.modeB`)}</option>
              </select>
            )}
            {blocks.length > 1 && <RemoveButton onClick={() => onChange(blocks.filter((_, i) => i !== index))} />}
          </div>
          <ColumnPicker
            label={t(`${BASE}.items`)}
            columns={columns}
            value={block.items}
            onChange={(items) => change(index, { items })}
          />
        </div>
      ))}
      <AddButton onClick={() => onChange([...blocks, { name: '', items: [], mode: 'A' }])}>
        {t(`${BASE}.${hasMode ? 'addConstruct' : 'addFactor'}`)}
      </AddButton>
    </div>
  )
}

function PathsInput({ params, onChange }: { params: Params; onChange: (change: Params) => void }) {
  const { t } = useLabText()
  const names = listOf<Block>(params.constructs)
    .map(({ name }) => name)
    .filter((name) => name.trim())
  const paths = listOf<Path>(params.paths)
  const moderations = listOf<Moderation>(params.moderations)
  const select = (value: string, label: string, set: (value: string) => void) => (
    <select value={value} aria-label={label} onChange={(event) => set(event.target.value)} className={selectClass}>
      <option value="">{label}</option>
      {names.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  )
  const setPath = (index: number, part: Partial<Path>) =>
    onChange({ paths: paths.map((path, i) => (i === index ? { ...path, ...part } : path)) })
  const setModeration = (index: number, part: Partial<Moderation>) =>
    onChange({ moderations: moderations.map((item, i) => (i === index ? { ...item, ...part } : item)) })

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{t(`${BASE}.paths`)}</p>
        {paths.map((path, index) => (
          <div key={index} className="flex items-center gap-2">
            {select(path.from, t(`${BASE}.from`), (from) => setPath(index, { from }))}
            <span aria-hidden>→</span>
            {select(path.to, t(`${BASE}.to`), (to) => setPath(index, { to }))}
            <RemoveButton onClick={() => onChange({ paths: paths.filter((_, i) => i !== index) })} />
          </div>
        ))}
        <AddButton onClick={() => onChange({ paths: [...paths, { from: '', to: '' }] })}>
          {t(`${BASE}.addPath`)}
        </AddButton>
        <p className="text-xs text-muted-foreground">{t(`${BASE}.mediationHint`)}</p>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">
          {t(`${BASE}.moderations`)}{' '}
          <span className="font-normal text-muted-foreground">({t(`${BASE}.optional`)})</span>
        </p>
        {moderations.map((item, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center">
            {select(item.predictor, t(`${BASE}.from`), (predictor) => setModeration(index, { predictor }))}
            {select(item.moderator, t(`${BASE}.moderator`), (moderator) => setModeration(index, { moderator }))}
            {select(item.to, t(`${BASE}.to`), (to) => setModeration(index, { to }))}
            <RemoveButton onClick={() => onChange({ moderations: moderations.filter((_, i) => i !== index) })} />
          </div>
        ))}
        <AddButton
          onClick={() => onChange({ moderations: [...moderations, { predictor: '', moderator: '', to: '' }] })}
        >
          {t(`${BASE}.addModeration`)}
        </AddButton>
      </div>
    </>
  )
}

function StepsInput({
  columns,
  value,
  onChange,
}: {
  columns: LabColumn[]
  value: Step[]
  onChange: (value: Step[]) => void
}) {
  const { t } = useLabText()
  const change = (index: number, part: Partial<Step>) =>
    onChange(value.map((step, i) => (i === index ? { ...step, ...part } : step)))

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">{t(`${BASE}.steps`)}</p>
      {value.map((step, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-xl border p-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium tabular-nums">{index + 1}.</span>
            <select
              value={step.op}
              aria-label={t(`${BASE}.steps`)}
              onChange={(event) => change(index, { op: event.target.value, columns: [] })}
              className={selectClass}
            >
              {STEP_OPS.map((op) => (
                <option key={op} value={op}>
                  {t(`${BASE}.stepOps.${op}`)}
                </option>
              ))}
            </select>
            <RemoveButton onClick={() => onChange(value.filter((_, i) => i !== index))} />
          </div>
          {(step.op === 'mean' || step.op === 'sum') && (
            <Input
              value={step.name ?? ''}
              maxLength={60}
              aria-label={t(`${BASE}.newName`)}
              placeholder={t(`${BASE}.newName`)}
              onChange={(event) => change(index, { name: event.target.value })}
              className="h-9"
            />
          )}
          {step.op !== 'duplicates' && (
            <ColumnPicker
              label={t(`${BASE}.fields.columns`)}
              // Personal columns are listed only where they can be removed.
              columns={
                step.op === 'dropColumns' || step.op === 'dropMissing'
                  ? columns
                  : columns.filter((column) => fits(column, 'numeric'))
              }
              value={step.columns ?? []}
              onChange={(chosen) => change(index, { columns: chosen })}
            />
          )}
        </div>
      ))}
      <AddButton onClick={() => onChange([...value, { op: STEP_OPS[0], columns: [] }])}>
        {t(`${BASE}.addStep`)}
      </AddButton>
    </div>
  )
}

function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" className="w-fit" onClick={onClick}>
      <Plus />
      {children}
    </Button>
  )
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  const { t } = useLabText()
  return (
    <Button type="button" size="icon" variant="ghost" aria-label={t(`${BASE}.remove`)} onClick={onClick}>
      <X />
    </Button>
  )
}
