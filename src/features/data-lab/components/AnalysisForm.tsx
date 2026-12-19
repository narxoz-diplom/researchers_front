import { useState, type ReactNode } from 'react'
import { Crown, Loader2, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { FREE_KINDS, KIND_GROUPS, NO_DEMO_KINDS, fieldsOf, missingIn } from '../kinds'
import type { LabFileDetail, LabStatus, Params, RunInput } from '../types'
import { LAB, useLabText } from '../useLabText'
import { FieldInput } from './FieldInput'

const BASE = `${LAB}.form`

interface Props {
  status: LabStatus
  file: LabFileDetail
  kind: string
  params: Params
  isRunning: boolean
  proOffer: ReactNode
  onKind: (kind: string) => void
  onParams: (params: Params) => void
  onRun: (input: RunInput) => void
}

export function AnalysisForm({ status, file, kind, params, isRunning, proOffer, onKind, onParams, onRun }: Props) {
  const { t } = useLabText()
  const [consent, setConsent] = useState(false)
  const [isShown, setIsShown] = useState(false)
  const { isText } = file
  const columns = file.profile.kind === 'table' ? file.profile.columns : []
  const isFree = FREE_KINDS.includes(kind)
  const isDemo = !status.isPro && !isFree && file.isDemo && !NO_DEMO_KINDS.includes(kind)
  const isLocked = !status.isPro && !isFree && !(isDemo && status.demoAvailable)
  const missing = kind === 'qualitative' && !consent ? 'consent' : missingIn(kind, params, isText)

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold">{t(`${BASE}.title`)}</h2>
      <div className="mt-4 flex flex-col gap-4">
        {KIND_GROUPS.map(({ id, kinds }) => {
          const offered = isText ? kinds.filter((name) => name === 'qualitative') : kinds
          if (!offered.length) return null
          return (
            <div key={id} role="group" aria-label={t(`${BASE}.groups.${id}`)}>
              <p className="text-xs font-medium text-muted-foreground">{t(`${BASE}.groups.${id}`)}</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {offered.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={kind === name}
                    onClick={() => {
                      setIsShown(false)
                      onKind(name)
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-left text-sm transition-colors',
                      kind === name ? 'border-primary bg-primary/10 font-medium text-primary' : 'hover:bg-muted',
                    )}
                  >
                    {t(`${LAB}.kinds.${name}.title`)}
                    {!status.isPro && !FREE_KINDS.includes(name) && (
                      <Crown aria-label="PRO" className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {kind && (
        <form
          className="mt-6 flex flex-col gap-5 border-t pt-5"
          onSubmit={(event) => {
            event.preventDefault()
            setIsShown(true)
            if (!missing && !isLocked) onRun({ fileId: file.id, kind, params, consent: consent || undefined })
          }}
        >
          <div>
            <h3 className="font-semibold">{t(`${LAB}.kinds.${kind}.title`)}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(`${LAB}.kinds.${kind}.text`)}</p>
          </div>
          {isLocked ? (
            <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 text-sm">
              <p className="flex gap-2">
                <Crown className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                {t(`${BASE}.${NO_DEMO_KINDS.includes(kind) || !status.demoAvailable ? 'locked' : 'lockedDemo'}`)}
              </p>
              {proOffer}
            </div>
          ) : (
            <>
              {fieldsOf(kind, params, isText).map((field) => (
                <FieldInput
                  key={'name' in field ? field.name : field.type}
                  field={field}
                  kind={kind}
                  params={params}
                  columns={columns}
                  onChange={(change) => onParams({ ...params, ...change })}
                />
              ))}
              {kind === 'qualitative' && (
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-primary"
                  />
                  {t(`${BASE}.consent`)}
                </label>
              )}
              {isDemo && <p className="text-sm text-muted-foreground">{t(`${BASE}.demoNote`)}</p>}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="lg" disabled={isRunning || !status.labAvailable}>
                  {isRunning ? <Loader2 className="animate-spin" /> : <Play />}
                  {t(`${BASE}.${isRunning ? 'running' : 'run'}`)}
                </Button>
                {isShown && missing && (
                  <p role="alert" className="text-sm text-destructive">
                    {t(`${BASE}.missing.${missing}`)}
                  </p>
                )}
              </div>
            </>
          )}
        </form>
      )}
    </section>
  )
}
