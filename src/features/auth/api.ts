import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { User } from '@/shared/types'
import type { AuthorApplicationPayload } from '@/features/authors/types'

export interface LoginPayload {
  email: string
  password: string
}


export interface RegisterPayload {
  email: string
  password: string
  fullName: string
  role: 'SUBSCRIBER' | 'AUTHOR'
  /** Required for AUTHOR: the accepted public offer. */
  authorApplication?: AuthorApplicationPayload
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  user: User
}

export interface RegisterResponse {
  /** Activated as soon as the user follows the emailed confirmation link. */
  message: 'VERIFY_EMAIL'
  email: string
  /** Outside production without SMTP: the link that would have been emailed. */
  devVerifyUrl?: string
  /** The confirmation email could not be sent; the admin path still works. */
  mailFailed?: true
}

/** The confirmed user is signed in right away. */
export interface VerifyEmailResponse extends AuthResponse {
  message: 'EMAIL_VERIFIED'
}

export interface MessageResponse {
  message: string
  devVerifyUrl?: string
}

export const authApi = {
  login: (data: LoginPayload) =>
    api.post<AuthResponse>(API.auth.login, data).then((r) => r.data),

  register: (data: RegisterPayload) =>
    api.post<RegisterResponse>(API.auth.register, data).then((r) => r.data),

  verifyEmail: (token: string) =>
    api.post<VerifyEmailResponse>(API.auth.verifyEmail, { token }).then((r) => r.data),

  resendVerification: (email: string) =>
    api
      .post<MessageResponse>(API.auth.resendVerification, { email })
      .then((r) => r.data),

  logout: (refreshToken: string) =>
    api.post(API.auth.logout, { refreshToken }).then((r) => r.data),

  refresh: (refreshToken: string) =>
    api.post<AuthResponse>(API.auth.refresh, { refreshToken }).then((r) => r.data),

  me: () => api.get<User>(API.auth.me).then((r) => r.data),
}
