import { useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { isAxiosError } from 'axios'
import { Calculator } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { researchRequestsApi } from '../api'
import { createTranscriptionRequestSchema, type TranscriptionRequestSchema } from '../schemas'
import {
  estimateTranscriptionPrice,
  formatTenge,
  TRANSCRIPTION_DEADLINES,
  TRANSCRIPTION_LANGUAGES,
  type TranscriptionDeadline,
  type TranscriptionLanguage,
} from '../transcription'
import type { TranscriptionRequestPayload } from '../types'
import { ContactFields, RequestFormFooter, RequestSent } from './RequestFormParts'

/** The «Стенограмма» order: a link to the recording, its language and length. */
export function TranscriptionRequestForm() {
  const { t, i18n } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const schema = useMemo(() => createTranscriptionRequestSchema(t), [t])
  const [sent, setSent] = useState(false)

  const form = useForm<TranscriptionRequestSchema>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      email: user?.email ?? '',
      phone: '',
      organization: '',
      mediaUrl: '',
      mediaLanguage: '',
      durationMinutes: '',
      deadline: 'standard',
      details: '',
      consent: false,
      website: '',
    },
  })

  const [language, minutes, deadline] = useWatch({
    control: form.control,
    name: ['mediaLanguage', 'durationMinutes', 'deadline'],
  })
  const minutesNumber = Number(minutes)
  const estimate =
    (TRANSCRIPTION_LANGUAGES as readonly string[]).includes(language) &&
    Number.isInteger(minutesNumber) &&
    minutesNumber >= 1 &&
    minutesNumber <= 6000
      ? estimateTranscriptionPrice(
          language as TranscriptionLanguage,
          minutesNumber,
          deadline as TranscriptionDeadline | '',
        )
      : null

  const { mutate, isPending } = useMutation({
    mutationFn: (payload: TranscriptionRequestPayload) => researchRequestsApi.createTranscription(payload),
    onSuccess: () => {
      setSent(true)
      form.reset({ ...form.getValues(), mediaUrl: '', durationMinutes: '', details: '', consent: false })
    },
    onError: (err) => {
      const tooMany = isAxiosError(err) && err.response?.status === 429
      form.setError('root', {
        message: tooMany ? t('research.form.tooMany') : t('research.form.failed'),
      })
    },
  })

  function onSubmit(values: TranscriptionRequestSchema) {
    mutate({
      fullName: values.fullName,
      email: values.email,
      mediaUrl: values.mediaUrl,
      mediaLanguage: values.mediaLanguage as TranscriptionLanguage,
      language: i18n.language === 'kk' ? 'kk' : 'ru',
      consent: true,
      ...(values.phone ? { phone: values.phone } : {}),
      ...(values.organization ? { organization: values.organization } : {}),
      ...(values.durationMinutes ? { durationMinutes: Number(values.durationMinutes) } : {}),
      ...(values.deadline ? { deadline: values.deadline as TranscriptionDeadline } : {}),
      ...(values.details ? { details: values.details } : {}),
      ...(values.website ? { website: values.website } : {}),
    })
  }

  if (sent) {
    return (
      <RequestSent
        title={t('research.form.sentTitle')}
        description={t('research.transcription.form.sentDescription')}
        onAgain={() => setSent(false)}
      />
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
          name="mediaUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('research.transcription.form.mediaUrl')}</FormLabel>
              <FormControl>
                <Input type="url" inputMode="url" placeholder="https://drive.google.com/…" {...field} />
              </FormControl>
              <FormDescription>{t('research.transcription.form.mediaUrlHint')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="mediaLanguage"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('research.transcription.form.mediaLanguage')}</FormLabel>
              <div className="flex flex-wrap gap-2">
                {TRANSCRIPTION_LANGUAGES.map((lang) => (
                  <Button
                    key={lang}
                    type="button"
                    size="sm"
                    variant={field.value === lang ? 'default' : 'outline'}
                    aria-pressed={field.value === lang}
                    onClick={() => field.onChange(lang)}
                  >
                    {t(`research.transcription.languages.${lang}`)}
                  </Button>
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="durationMinutes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('research.transcription.form.duration')}{' '}
                  <span className="font-normal text-muted-foreground">{t('research.form.optional')}</span>
                </FormLabel>
                <FormControl>
                  <Input type="number" inputMode="numeric" min={1} max={6000} placeholder="45" {...field} />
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
                <FormLabel>{t('research.form.deadline')}</FormLabel>
                <div className="flex flex-wrap gap-2">
                  {TRANSCRIPTION_DEADLINES.map((d) => (
                    <Button
                      key={d}
                      type="button"
                      size="sm"
                      variant={field.value === d ? 'default' : 'outline'}
                      aria-pressed={field.value === d}
                      onClick={() => field.onChange(d)}
                    >
                      {t(`research.transcription.deadlines.${d}`)}
                    </Button>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {estimate !== null && (
          <p className="flex items-start gap-2 rounded-lg bg-primary/5 p-3 text-sm">
            <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <span className="font-medium">
                {t('research.transcription.form.estimate', { amount: formatTenge(estimate, i18n.language) })}
              </span>{' '}
              <span className="text-muted-foreground">{t('research.transcription.form.estimateNote')}</span>
            </span>
          </p>
        )}

        <FormField
          control={form.control}
          name="details"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('research.transcription.form.details')}{' '}
                <span className="font-normal text-muted-foreground">{t('research.form.optional')}</span>
              </FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder={t('research.transcription.form.detailsPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <ContactFields />

        <RequestFormFooter isPending={isPending} submitLabel={t('research.transcription.form.submit')} />
      </form>
    </Form>
  )
}
