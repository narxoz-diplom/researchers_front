import { z } from 'zod'
import type { TFunction } from 'i18next'
import { RESEARCH_DEADLINES, RESEARCH_REQUEST_SERVICE_IDS } from './services'

/** Same rules as the API (CreateResearchRequestDto). */
export function createResearchRequestSchema(t: TFunction) {
  return z.object({
    serviceId: z
      .string()
      .refine(
        (v) => (RESEARCH_REQUEST_SERVICE_IDS as string[]).includes(v),
        t('research.form.validation.service'),
      ),
    fullName: z.string().trim().min(2, t('research.form.validation.fullName')).max(200),
    email: z.string().trim().email(t('research.form.validation.email')).max(200),
    phone: z
      .string()
      .trim()
      .refine((v) => v === '' || /^\+?[\d\s()-]{10,20}$/.test(v), t('research.form.validation.phone')),
    organization: z.string().trim().max(200),
    problem: z
      .string()
      .trim()
      .min(20, t('research.form.validation.problem'))
      .max(3000, t('research.form.validation.tooLong')),
    goal: z
      .string()
      .trim()
      .min(10, t('research.form.validation.goal'))
      .max(3000, t('research.form.validation.tooLong')),
    dataInfo: z.string().trim().max(2000, t('research.form.validation.tooLong')),
    deadline: z.string().refine(
      (v) => v === '' || (RESEARCH_DEADLINES as readonly string[]).includes(v),
    ),
    consent: z.boolean().refine((v) => v, t('research.form.validation.consent')),
    website: z.string(),
  })
}

export type ResearchRequestSchema = z.infer<ReturnType<typeof createResearchRequestSchema>>
