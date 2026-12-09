import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { isAxiosError } from 'axios'
import { CheckCircle, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { researchRequestsApi } from '../api'
import { createResearchRequestSchema, type ResearchRequestSchema } from '../schemas'
import {
  RESEARCH_DEADLINES,
  RESEARCH_REQUEST_SERVICE_IDS,
  researchServiceTitleKey,
  type ResearchDeadline,
  type ResearchRequestServiceId,
} from '../services'
import type { ResearchRequestPayload } from '../types'

export function ResearchRequestForm({
  serviceId,
  onServiceChange,
}: {
  /** Service picked on a card above the form. */
  serviceId: ResearchRequestServiceId | ''
  onServiceChange: (id: ResearchRequestServiceId) => void
}) {
  const { t, i18n } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const schema = useMemo(() => createResearchRequestSchema(t), [t])
  const [sent, setSent] = useState(false)

  const form = useForm<ResearchRequestSchema>({
    resolver: zodResolver(schema),
    defaultValues: {
      serviceId,
      fullName: user?.fullName ?? '',
      email: user?.email ?? '',
      phone: '',
      organization: '',
      problem: '',
      goal: '',
      dataInfo: '',
      deadline: '',
      consent: false,
      website: '',
    },
  })

  // A card above the form was clicked: show that service in the form.
  useEffect(() => {
    if (serviceId && form.getValues('serviceId') !== serviceId) {
      form.setValue('serviceId', serviceId, { shouldValidate: form.formState.isSubmitted })
    }
  }, [serviceId, form])

  const { mutate, isPending } = useMutation({
    mutationFn: (payload: ResearchRequestPayload) => researchRequestsApi.create(payload),
    onSuccess: () => {
      setSent(true)
      form.reset({ ...form.getValues(), problem: '', goal: '', dataInfo: '', consent: false })
    },
    onError: (err) => {
      const tooMany = isAxiosError(err) && err.response?.status === 429
      form.setError('root', {
        message: tooMany ? t('research.form.tooMany') : t('research.form.failed'),
      })
    },
  })

  function onSubmit(values: ResearchRequestSchema) {
    mutate({
      serviceId: values.serviceId as ResearchRequestServiceId,
      fullName: values.fullName,
      email: values.email,
      problem: values.problem,
      goal: values.goal,
      language: i18n.language === 'kk' ? 'kk' : 'ru',
      consent: true,
      ...(values.phone ? { phone: values.phone } : {}),
      ...(values.organization ? { organization: values.organization } : {}),
      ...(values.dataInfo ? { dataInfo: values.dataInfo } : {}),
      ...(values.deadline ? { deadline: values.deadline as ResearchDeadline } : {}),
      ...(values.website ? { website: values.website } : {}),
    })
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border bg-card p-8 text-center shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <CheckCircle className="h-7 w-7" />
        </div>
        <div>
          <h3 className="text-xl font-semibold">{t('research.form.sentTitle')}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {t('research.form.sentDescription')}
          </p>
        </div>
        <Button variant="outline" onClick={() => setSent(false)}>
          {t('research.form.sendAnother')}
        </Button>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-8"
        noValidate
      >
        <FormField
          control={form.control}
          name="serviceId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('research.form.service')}</FormLabel>
              <Select
                value={field.value}
                onValueChange={(v) => {
                  const id = (v ?? '') as ResearchRequestServiceId
                  field.onChange(id)
                  if (id) onServiceChange(id)
                }}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('research.form.servicePlaceholder')}>
                      {field.value ? t(researchServiceTitleKey(field.value)) : t('research.form.servicePlaceholder')}
                    </SelectValue>
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {RESEARCH_REQUEST_SERVICE_IDS.map((id) => (
                    <SelectItem key={id} value={id}>
                      {t(researchServiceTitleKey(id))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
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
            control={form.control}
            name="organization"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('research.form.organization')}{' '}
                  <span className="font-normal text-muted-foreground">{t('research.form.optional')}</span>
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="organization"
                    placeholder={t('research.form.organizationPlaceholder')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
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
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('research.form.phone')}{' '}
                  <span className="font-normal text-muted-foreground">{t('research.form.optional')}</span>
                </FormLabel>
                <FormControl>
                  <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 701 123 45 67" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="problem"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('research.form.problem')}</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder={t('research.form.problemPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="goal"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('research.form.goal')}</FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder={t('research.form.goalPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="dataInfo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('research.form.dataInfo')}{' '}
                <span className="font-normal text-muted-foreground">{t('research.form.optional')}</span>
              </FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder={t('research.form.dataInfoPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="deadline"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('research.form.deadline')}{' '}
                <span className="font-normal text-muted-foreground">{t('research.form.optional')}</span>
              </FormLabel>
              <div className="flex flex-wrap gap-2">
                {RESEARCH_DEADLINES.map((d) => (
                  <Button
                    key={d}
                    type="button"
                    size="sm"
                    variant={field.value === d ? 'default' : 'outline'}
                    aria-pressed={field.value === d}
                    onClick={() => field.onChange(field.value === d ? '' : d)}
                  >
                    {t(`research.deadlines.${d}`)}
                  </Button>
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Spam trap: hidden from people and screen readers, bots fill it in. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input type="text" tabIndex={-1} autoComplete="off" {...form.register('website')} />
          </label>
        </div>

        <FormField
          control={form.control}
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

        {form.formState.errors.root && (
          <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {form.formState.errors.root.message}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{t('research.form.responseTime')}</p>
          <Button type="submit" size="lg" disabled={isPending} className="gap-2">
            <Send className="h-4 w-4" />
            {isPending ? t('research.form.sending') : t('research.form.submit')}
          </Button>
        </div>
      </form>
    </Form>
  )
}
