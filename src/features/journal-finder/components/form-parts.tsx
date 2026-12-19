import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string
  label: string
  hint?: string
  children: ReactNode
}) {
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

export function Choice<T extends string>({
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
