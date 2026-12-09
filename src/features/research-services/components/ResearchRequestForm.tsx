import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { isAxiosError } from 'axios'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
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
import { ContactFields, RequestFormFooter, RequestSent } from './RequestFormParts'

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
      <RequestSent
        title={t('research.form.sentTitle')}
        description={t('research.form.sentDescription')}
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

        <ContactFields />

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

        <RequestFormFooter isPending={isPending} submitLabel={t('research.form.submit')} />
      </form>
    </Form>
  )
}
