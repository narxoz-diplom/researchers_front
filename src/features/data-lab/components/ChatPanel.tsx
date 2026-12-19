import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Bot, Loader2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { dataLabApi, dataLabKeys } from '../api'
import type { LabOffer, LabStatus, Study } from '../types'
import { LAB, useLabText } from '../useLabText'

const BASE = `${LAB}.chat`
/** Limit of the API (data-lab.dto.ts): enough for a pasted SPSS output. */
const MAX_TEXT = 12_000
const HINTS = ['which', 'explain', 'paste'] as const

interface Props {
  study: Study
  status: LabStatus
  userId: string
  fileId: string | undefined
  onOffer: (offer: LabOffer) => void
}

/** The assistant advises and explains; its offers only fill in the form, the user starts them. */
export function ChatPanel({ study, status, userId, fileId, onOffer }: Props) {
  const { t, lang, errorText } = useLabText()
  const queryClient = useQueryClient()
  const [text, setText] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const left = Math.max(0, status.limits.aiPerDay - status.used.ai)
  const ask = useMutation({
    mutationFn: (question: string) => dataLabApi.ask(study.id, question, fileId, lang),
    onSuccess: (pair) => {
      setText('')
      queryClient.setQueryData<Study>(dataLabKeys.study(userId, study.id), (current) =>
        current ? { ...current, messages: [...current.messages, ...pair] } : current,
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: dataLabKeys.status(userId) }),
  })

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [study.messages.length, ask.isPending])

  const send = (event?: FormEvent) => {
    event?.preventDefault()
    const question = text.trim()
    if (question.length >= 2 && !ask.isPending && left > 0) ask.mutate(question)
  }

  return (
    <section className="flex flex-col rounded-2xl border bg-card shadow-sm">
      <div className="border-b p-5 pb-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Bot className="h-5 w-5 text-primary" />
          {t(`${BASE}.title`)}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.text`)}</p>
      </div>

      {(study.messages.length > 0 || ask.isPending) && (
        <div ref={list} aria-live="polite" className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto p-4">
          {study.messages.map((message) => (
            <div key={message.id} className={cn('flex flex-col gap-2', message.fromUser && 'items-end')}>
              <p
                className={cn(
                  'max-w-[90%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                  message.fromUser ? 'line-clamp-[12] bg-primary text-primary-foreground' : 'bg-muted',
                )}
              >
                {message.text}
              </p>
              {message.offers.map((offer, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => onOffer(offer)}
                  className="w-full rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-primary/10"
                >
                  <span className="font-medium text-primary">{t(`${LAB}.kinds.${offer.kind}.title`)}</span>
                  {offer.why && (
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{offer.why}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
          {ask.isPending && (
            <>
              <p className="line-clamp-6 max-w-[90%] self-end whitespace-pre-line break-words rounded-2xl bg-primary px-3.5 py-2.5 text-sm text-primary-foreground">
                {ask.variables}
              </p>
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t(`${BASE}.thinking`)}
              </p>
            </>
          )}
        </div>
      )}

      <form onSubmit={send} className="flex flex-col gap-3 p-4">
        {!study.messages.length && !ask.isPending && (
          <div className="flex flex-col gap-2">
            {HINTS.map((hint) => (
              <button
                key={hint}
                type="button"
                onClick={() => {
                  setText(t(`${BASE}.hints.${hint}`))
                  field.current?.focus()
                }}
                className="rounded-xl border px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
              >
                {t(`${BASE}.hints.${hint}`)}
              </button>
            ))}
          </div>
        )}
        {status.aiAvailable ? (
          <>
            <Textarea
              ref={field}
              value={text}
              maxLength={MAX_TEXT}
              aria-label={t(`${BASE}.placeholder`)}
              placeholder={t(`${BASE}.placeholder`)}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) send()
              }}
              className="max-h-48"
            />
            {ask.isError && (
              <p role="alert" className="text-sm text-destructive">
                {errorText(ask.error)}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {t(`${BASE}.left`, { left, limit: status.limits.aiPerDay })}
              </p>
              <Button type="submit" size="lg" disabled={ask.isPending || left === 0 || text.trim().length < 2}>
                <Send />
                {t(`${BASE}.send`)}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-sm">{t(`${LAB}.errors.AI_SERVICE_UNAVAILABLE`)}</p>
        )}
      </form>
    </section>
  )
}
