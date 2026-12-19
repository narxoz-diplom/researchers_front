import { useTranslation } from 'react-i18next'
import { extractApiError } from '@/shared/api/axios'
import type { LabLang } from './api'

export const LAB = 'research.dataLab'

export function useLabText() {
  const { t, i18n } = useTranslation()
  const lang: LabLang = i18n.language === 'ru' ? 'ru' : 'kk'

  /** The calculation server writes its own messages for people; everything else is a code. */
  const reason = (message: string | null | undefined) => {
    const key = `${LAB}.errors.${message}`
    if (message && i18n.exists(key)) return t(key)
    return message && /\s/.test(message) && /[Ѐ-ӿ]/.test(message) ? message : t(`${LAB}.errors.other`)
  }
  const errorText = (error: unknown) => reason(extractApiError(error)?.message)

  return { t, lang, reason, errorText }
}

export function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
