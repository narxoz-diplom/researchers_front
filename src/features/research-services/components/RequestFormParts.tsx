import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { CheckCircle, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'

/** Fields every request form has; each form's schema includes them. */
interface ContactValues {
  fullName: string
  organization: string
  email: string
  phone: string
  consent: boolean
  website: string
}

function Optional() {
  const { t } = useTranslation()
  return <span className="font-normal text-muted-foreground">{t('research.form.optional')}</span>
}

/** Name, organization, email and phone. */
export function ContactFields() {
  const { t } = useTranslation()
  const { control } = useFormContext<ContactValues>()

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <FormField
        control={control}
        name="fullName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('research.form.fullName')}</FormLabel>
            <FormControl>
              <Input autoComplete="name" placeholder={t('research.form.fullNamePlaceholder')} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="organization"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {t('research.form.organization')} <Optional />
            </FormLabel>
            <FormControl>
              <Input autoComplete="organization" placeholder={t('research.form.organizationPlaceholder')} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('research.form.email')}</FormLabel>
            <FormControl>
              <Input type="email" autoComplete="email" placeholder="name@example.kz" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {t('research.form.phone')} <Optional />
            </FormLabel>
            <FormControl>
              <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 701 123 45 67" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  )
}

/** The hidden spam trap, the consent box, the server error and the submit button. */
export function RequestFormFooter({ isPending, submitLabel }: { isPending: boolean; submitLabel: string }) {
  const { t } = useTranslation()
  const { control, register, formState } = useFormContext<ContactValues>()

  return (
    <>
      {/* Spam trap: hidden from people and screen readers, bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
        </label>
      </div>

      <FormField
        control={control}
        name="consent"
        render={({ field }) => (
          <FormItem>
            <label className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 text-sm leading-snug">
              <FormControl>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                  checked={Boolean(field.value)}
                  onChange={(e) => field.onChange(e.target.checked)}
                  onBlur={field.onBlur}
                  ref={field.ref}
                />
              </FormControl>
              <span>{t('research.form.consent')}</span>
            </label>
            <FormMessage />
          </FormItem>
        )}
      />

      {formState.errors.root && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formState.errors.root.message}</p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">{t('research.form.responseTime')}</p>
        <Button type="submit" size="lg" disabled={isPending} className="gap-2">
          <Send className="h-4 w-4" />
          {isPending ? t('research.form.sending') : submitLabel}
        </Button>
      </div>
    </>
  )
}

/** Shown in place of a form once the request went through. */
export function RequestSent({
  title,
  description,
  onAgain,
}: {
  title: string
  description: string
  onAgain: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border bg-card p-8 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
        <CheckCircle className="h-7 w-7" />
      </div>
      <div>
        <h3 className="text-xl font-semibold">{title}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      </div>
      <Button variant="outline" onClick={onAgain}>
        {t('research.form.sendAnother')}
      </Button>
    </div>
  )
}
