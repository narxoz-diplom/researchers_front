import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Clock, Crown, Loader2, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { formatDate, formatNumber } from '@/features/journal-finder/useJournalText'
import { cn } from '@/lib/utils'
import { dataLabApi, dataLabKeys } from '../api'
import type { LabStatus } from '../types'
import { LAB, useLabText } from '../useLabText'

const BASE = `${LAB}.plan`
const WHATSAPP = { href: 'https://wa.me/77771550544', label: '+7 777 155 05 44' }

/** The plan, what is left of it today and the way to PRO. Shown in the lab and in the profile. */
export function PlanPanel({ status, userId }: { status: LabStatus; userId: string }) {
  const { t } = useLabText()
  const { limits, used, isPro } = status
  const meters = [
    { name: 'ai', used: used.ai, limit: limits.aiPerDay },
    { name: 'runs', used: used.runs, limit: limits.runsPerDay },
    { name: 'files', used: used.files, limit: limits.files },
  ]

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{t(`${BASE}.title`)}</h2>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
            isPro ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
          )}
        >
          {isPro && <Crown className="h-3 w-3" />}
          {isPro ? 'PRO' : 'FREE'}
        </span>
      </div>
      {status.expiresAt && (
        <p className="mt-1 text-sm text-muted-foreground">
          {t(`${BASE}.until`, { date: formatDate(status.expiresAt) })}
        </p>
      )}
      <dl className="mt-4 flex flex-col gap-3">
        {meters.map(({ name, used: count, limit }) => (
          <div key={name}>
            <div className="flex justify-between gap-2 text-sm">
              <dt className="text-muted-foreground">{t(`${BASE}.${name}`)}</dt>
              <dd className="font-medium tabular-nums">
                {count} / {limit}
              </dd>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(100, limit ? (count / limit) * 100 : 100)}%` }}
              />
            </div>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {t(`${BASE}.rules`, { mb: limits.fileMb, days: limits.keepDays })}
      </p>
      <div className="mt-4">
        <ProOffer status={status} userId={userId} />
      </div>
    </section>
  )
}

/** Nothing is sold until the admin has set a price. */
export function ProOffer({ status, userId }: { status: LabStatus; userId: string }) {
  const { t } = useLabText()
  const [isOpen, setIsOpen] = useState(false)

  if (status.pendingPayment) {
    return (
      <p className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm">
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        {t(`${BASE}.pending`, { date: formatDate(status.pendingPayment.createdAt) })}
      </p>
    )
  }
  if (!status.offer) {
    return status.isPro ? null : <p className="text-xs text-muted-foreground">{t(`${BASE}.notOnSale`)}</p>
  }
  // An admin has PRO without a term; there is nothing to sell.
  if (status.isPro && !status.expiresAt) return null

  return (
    <>
      <Button
        type="button"
        size="lg"
        variant={status.isPro ? 'outline' : 'default'}
        className="w-full"
        onClick={() => setIsOpen(true)}
      >
        <Crown />
        {t(`${BASE}.${status.isPro ? 'extend' : 'buy'}`)}
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <BuyPro status={status} offer={status.offer} userId={userId} onDone={() => setIsOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  )
}

function BuyPro({
  status,
  offer,
  userId,
  onDone,
}: {
  status: LabStatus
  offer: NonNullable<LabStatus['offer']>
  userId: string
  onDone: () => void
}) {
  const { t, errorText } = useLabText()
  const queryClient = useQueryClient()
  const price = `${formatNumber(offer.price)} ₸`
  const { pro } = status.plans
  const features = t(`${BASE}.features`, {
    returnObjects: true,
    ai: pro.aiPerDay,
    files: pro.files,
    mb: pro.fileMb,
  }) as string[]
  const declare = useMutation({
    mutationFn: dataLabApi.declarePayment,
    onSuccess: () => {
      toast.success(t(`${BASE}.declared`))
      onDone()
    },
    onError: (error) => toast.error(errorText(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: dataLabKeys.status(userId) }),
  })

  return (
    <>
      <DialogTitle className="pr-8 text-lg font-semibold">{t(`${BASE}.dialogTitle`)}</DialogTitle>
      <DialogDescription>{t(`${BASE}.price`, { price, days: offer.days })}</DialogDescription>
      <ul className="flex flex-col gap-1.5">
        {features.map((item) => (
          <li key={item} className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            {item}
          </li>
        ))}
      </ul>
      <div className="rounded-xl border bg-white p-3 text-center">
        <img src="/kaspi-qr.png" alt="Kaspi QR" className="mx-auto max-h-64 w-auto" />
      </div>
      <ol className="list-decimal space-y-1 pl-5">
        {(t(`${BASE}.steps`, { returnObjects: true, price }) as string[]).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
      <a
        href={WHATSAPP.href}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 transition-colors hover:bg-emerald-500/20"
      >
        <MessageCircle className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          {t('checkout.receiptWhatsapp')} <span className="font-semibold whitespace-nowrap">{WHATSAPP.label}</span>
        </span>
      </a>
      <Button type="button" size="lg" disabled={declare.isPending} onClick={() => declare.mutate()}>
        {declare.isPending && <Loader2 className="animate-spin" />}
        {t(`${BASE}.paid`)}
      </Button>
    </>
  )
}
