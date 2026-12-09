import { z } from 'zod'
import type { TFunction } from 'i18next'
import { RESEARCH_DEADLINES, RESEARCH_REQUEST_SERVICE_IDS } from './services'
import { TRANSCRIPTION_DEADLINES, TRANSCRIPTION_LANGUAGES } from './transcription'

function contactFields(t: TFunction) {
  return {
    fullName: z.string().trim().min(2, t('research.form.validation.fullName')).max(200),
    email: z.string().trim().email(t('research.form.validation.email')).max(200),
    phone: z
      .string()
      .trim()
      .refine((v) => v === '' || /^\+?[\d\s()-]{10,20}$/.test(v), t('research.form.validation.phone')),
    organization: z.string().trim().max(200),
    consent: z.boolean().refine((v) => v, t('research.form.validation.consent')),
    website: z.string(),
  }
}

/** Same rules as the API (CreateResearchRequestDto). */
export function createResearchRequestSchema(t: TFunction) {
  return z.object({
    serviceId: z
      .string()
      .refine(
        (v) => (RESEARCH_REQUEST_SERVICE_IDS as string[]).includes(v),
        t('research.form.validation.service'),
      ),
    ...contactFields(t),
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
  })
}

export type ResearchRequestSchema = z.infer<ReturnType<typeof createResearchRequestSchema>>

/** Same rules as the API (CreateTranscriptionRequestDto). */
export function createTranscriptionRequestSchema(t: TFunction) {
  return z.object({
    ...contactFields(t),
    mediaUrl: z
      .string()
      .trim()
      .max(2000, t('research.form.validation.tooLong'))
      .refine((v) => /^https?:\/\/\S+\.\S+/i.test(v), t('research.transcription.form.validation.mediaUrl')),
    mediaLanguage: z
      .string()
      .refine(
        (v) => (TRANSCRIPTION_LANGUAGES as readonly string[]).includes(v),
        t('research.transcription.form.validation.mediaLanguage'),
      ),
    durationMinutes: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 6000),
        t('research.transcription.form.validation.duration'),
      ),
    deadline: z.string().refine((v) => v === '' || (TRANSCRIPTION_DEADLINES as readonly string[]).includes(v)),
    details: z.string().trim().max(2000, t('research.form.validation.tooLong')),
  })
}

export type TranscriptionRequestSchema = z.infer<ReturnType<typeof createTranscriptionRequestSchema>>
