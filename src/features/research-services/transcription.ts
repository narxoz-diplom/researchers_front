/**
 * «Стенограмма»: text of an audio or video recording in Kazakh or Russian.
 * Keep the codes in sync with the API (research-services.constants.ts).
 *
 * Prices are per minute of recording: an AI draft checked and edited by a person.
 * Market reference (2026): fully manual transcription runs up to ~500 ₸/min,
 * raw machine transcripts ~50 ₸/min; Kazakh and mixed speech take more editing.
 */
export const TRANSCRIPTION_LANGUAGES = ['kk', 'ru', 'mixed'] as const

export type TranscriptionLanguage = (typeof TRANSCRIPTION_LANGUAGES)[number]

export const TRANSCRIPTION_DEADLINES = ['standard', 'urgent', 'flexible'] as const

export type TranscriptionDeadline = (typeof TRANSCRIPTION_DEADLINES)[number]

/** Tenge per minute of recording. */
export const TRANSCRIPTION_PRICE_PER_MINUTE: Record<TranscriptionLanguage, number> = {
  ru: 200,
  kk: 250,
  mixed: 300,
}

/** Price rows in the order shown on the page. */
export const TRANSCRIPTION_PRICE_ROWS: TranscriptionLanguage[] = ['ru', 'kk', 'mixed']

/** Done within 24 hours. */
export const TRANSCRIPTION_URGENT_MARKUP = 0.5
/** Poor sound or three and more speakers, decided after listening. */
export const TRANSCRIPTION_HARD_AUDIO_MARKUP = 0.3
export const TRANSCRIPTION_MIN_ORDER = 3000
/** Doctoral students: confirmed by the admin when the price is agreed, not in the estimate. */
export const TRANSCRIPTION_DOCTORAL_DISCOUNT = 0.1

/** Rough price before anyone listened to the recording. */
export function estimateTranscriptionPrice(
  language: TranscriptionLanguage,
  minutes: number,
  deadline: TranscriptionDeadline | '',
): number {
  const base = TRANSCRIPTION_PRICE_PER_MINUTE[language] * minutes
  const total = deadline === 'urgent' ? base * (1 + TRANSCRIPTION_URGENT_MARKUP) : base
  return Math.max(TRANSCRIPTION_MIN_ORDER, Math.round(total / 50) * 50)
}

export function formatTenge(amount: number, language: string): string {
  return `${new Intl.NumberFormat(language === 'kk' ? 'kk-KZ' : 'ru-RU').format(amount)} ₸`
}
