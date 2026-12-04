import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CheckCircle, Loader2, Mail, XCircle } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { authApi } from '@/features/auth/api'
import { extractApiError } from '@/shared/api/axios'
import { cn } from '@/lib/utils'

type Status = 'loading' | 'success' | 'error'

/** After registration: the request went to the administrator, no email step. */
export function CheckEmailPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const email = searchParams.get('email') ?? ''

  return (
    <Card className="rounded-2xl shadow-sm border-border">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Mail className="h-7 w-7" />
        </div>
        <CardTitle className="text-2xl font-semibold">{t('auth.approvalSentTitle')}</CardTitle>
        <CardDescription>{t('auth.approvalSentDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-center">
        {email && (
          <p className="rounded-xl bg-muted px-4 py-3 text-sm font-medium break-all">{email}</p>
        )}
        <p className="text-sm text-muted-foreground">{t('auth.approvalSentHint')}</p>
        <Link to="/auth/login" className={cn(buttonVariants(), 'w-full')}>
          {t('auth.loginLink')}
        </Link>
      </CardContent>
    </Card>
  )
}

export function VerifyEmailPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [status, setStatus] = useState<Status>(token ? 'loading' : 'error')
  // The link is single-use: the request must go out exactly once per token, even when
  // React (StrictMode in development) runs the effect twice.
  const attemptedToken = useRef<string | null>(null)

  useEffect(() => {
    if (!token || attemptedToken.current === token) return
    attemptedToken.current = token

    authApi
      .verifyEmail(token)
      .then(() => setStatus('success'))
      .catch((err: unknown) => {
        // Opened twice (or already confirmed by an admin): the account is verified either way.
        setStatus(extractApiError(err)?.message === 'EMAIL_ALREADY_VERIFIED' ? 'success' : 'error')
      })
  }, [token])

  const icon =
    status === 'loading' ? (
      <Loader2 className="h-7 w-7 animate-spin" />
    ) : status === 'success' ? (
      <CheckCircle className="h-7 w-7" />
    ) : (
      <XCircle className="h-7 w-7" />
    )

  const title =
    status === 'loading'
      ? t('auth.verifyLoadingTitle')
      : status === 'success'
        ? t('auth.verifySuccessTitle')
        : t('auth.verifyErrorTitle')

  const description =
    status === 'loading'
      ? t('auth.verifyLoadingDescription')
      : status === 'success'
        ? t('auth.verifySuccessDescription')
        : t('auth.verifyErrorDescription')

  return (
    <Card className="rounded-2xl shadow-sm border-border">
      <CardHeader className="text-center">
        <div
          className={cn(
            'mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl',
            status === 'success' && 'bg-emerald-500/10 text-emerald-600',
            status === 'error' && 'bg-destructive/10 text-destructive',
            status === 'loading' && 'bg-primary/10 text-primary',
          )}
        >
          {icon}
        </div>
        <CardTitle className="text-2xl font-semibold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {status !== 'loading' && (
        <CardContent className="flex flex-col gap-3">
          {status === 'success' ? (
            <Link to="/auth/login" className={cn(buttonVariants(), 'w-full')}>
              {t('auth.loginLink')}
            </Link>
          ) : (
            <>
              <Link to="/auth/register" className={cn(buttonVariants(), 'w-full')}>
                {t('auth.registerLink')}
              </Link>
              <Link to="/auth/login" className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}>
                {t('auth.loginLink')}
              </Link>
            </>
          )}
        </CardContent>
      )}
    </Card>
  )
}
