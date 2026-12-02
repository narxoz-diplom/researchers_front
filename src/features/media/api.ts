import axios from 'axios'
import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { CloudinaryUploadResult, SignResponse, UploadResourceType } from './types'

export interface SignUploadPayload {
  resourceType: UploadResourceType
  folder: string
  publicId?: string
}

export const mediaApi = {
  sign: (payload: SignUploadPayload) =>
    api.post<SignResponse>(API.media.sign, payload).then((r) => r.data),

  uploadLocal: (
    file: File,
    payload: SignUploadPayload,
    onProgress?: (percent: number) => void,
  ) => {
    const form = new FormData()
    form.append('resourceType', payload.resourceType)
    form.append('folder', payload.folder)
    form.append('file', file)
    return api
      .post<CloudinaryUploadResult>(API.media.upload, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (!onProgress || !event.total) return
          onProgress(Math.round((event.loaded / event.total) * 100))
        },
      })
      .then((r) => r.data)
  },
}

/**
 * Cloudinary refuses images and raw files over 10 MB on the current plan
 * (videos up to 100 MB). Checked before uploading so the error is clear.
 */
export const CLOUDINARY_MAX_BYTES = { image: 10 * 1024 * 1024, raw: 10 * 1024 * 1024, video: 100 * 1024 * 1024 }

export function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`
}

export async function uploadToCloudinary(
  file: File,
  sign: SignResponse,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  const limit = CLOUDINARY_MAX_BYTES[sign.resourceType as keyof typeof CLOUDINARY_MAX_BYTES]
  if (limit && file.size > limit) {
    throw new Error(
      `«${file.name}»: ${formatMb(file.size)} — Cloudinary ${formatMb(limit)}-тан үлкен файлды қабылдамайды / не принимает файлы больше ${formatMb(limit)}`,
    )
  }
  const form = new FormData()
  form.append('file', file)
  form.append('api_key', sign.apiKey)
  form.append('timestamp', String(sign.timestamp))
  form.append('signature', sign.signature)
  form.append('folder', sign.folder)
  if (sign.publicId) form.append('public_id', sign.publicId)

  try {
    const { data } = await axios.post<CloudinaryUploadResult>(
      `https://api.cloudinary.com/v1_1/${sign.cloudName}/${sign.resourceType}/upload`,
      form,
      {
        onUploadProgress: (event) => {
          if (!onProgress || !event.total) return
          onProgress(Math.round((event.loaded / event.total) * 100))
        },
      },
    )
    return data
  } catch (err) {
    // Cloudinary explains refusals in { error: { message } }; keep that text.
    const reason = axios.isAxiosError<{ error?: { message?: string } }>(err)
      ? err.response?.data?.error?.message
      : undefined
    if (reason) throw new Error(`Cloudinary: ${reason}`)
    throw err
  }
}
