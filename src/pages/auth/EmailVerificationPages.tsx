import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { CheckCircle, Loader2, Mail, XCircle } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { authApi } from '@/features/auth/api'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { authStorage } from '@/shared/api/auth-storage'
import type { Role } from '@/shared/types'
import { extractApiError } from '@/shared/api/axios'
import { cn } from '@/lib/utils'

type Status = 'loading' | 'success' | 'error'

/** Where a freshly confirmed user starts: authors go to their studio, everyone else to the catalog. */
function homeFor(role: Role): string {
  return role === 'AUTHOR' ? '/studio' : '/catalog'
}

/** After registration: the emailed link activates the account. */
export function CheckEmailPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const state = useLocation().state as
    | { devVerifyUrl?: string; mailFailed?: true }
    | null
  const [devVerifyUrl, setDevVerifyUrl] = useState(state?.devVerifyUrl)

  const { mutate: resend, isPending: resending } = useMutation({
    mutationFn: () => authApi.resendVerification(email),
    onSuccess: (data) => {
      if (data.devVerifyUrl) setDevVerifyUrl(data.devVerifyUrl)
      toast.success(t('auth.verificationResent'))
    },
    onError: () => toast.error(t('auth.verificationResendFailed')),
  })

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
        <p className="text-sm text-muted-foreground">
          {state?.mailFailed ? t('auth.verifyMailFailed') : t('auth.selfVerifyHint')}
        </p>
        <p className="text-sm text-muted-foreground">{t('auth.approvalSentHint')}</p>
        {devVerifyUrl && (
          <a
            href={devVerifyUrl}
            className="break-all rounded-xl border border-dashed border-border px-4 py-3 text-xs text-primary hover:underline"
          >
            {devVerifyUrl}
          </a>
        )}
        <Link to="/auth/login" className={cn(buttonVariants(), 'w-full')}>
          {t('auth.loginLink')}
        </Link>
        {email && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={resending}
            onClick={() => resend()}
          >
            {resending ? t('common.sending') : t('auth.resendVerification')}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export function VerifyEmailPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [status, setStatus] = useState<Status>(token ? 'loading' : 'error')
  const signIn = useAuthStore((s) => s.login)
  // Set when the confirmation also signed the user in (not when the link was already used).
  const [home, setHome] = useState<string | null>(null)
  // The link is single-use: the request must go out exactly once per token, even when
  // React (StrictMode in development) runs the effect twice.
  const attemptedToken = useRef<string | null>(null)

  useEffect(() => {
    if (!token || attemptedToken.current === token) return
    attemptedToken.current = token

    authApi
      .verifyEmail(token)
      .then((data) => {
        signIn(data.user, data.accessToken, data.refreshToken)
        authStorage.setRefresh(data.refreshToken)
        setHome(homeFor(data.user.role))
        setStatus('success')
      })
      .catch((err: unknown) => {
        // Opened twice (or already confirmed by an admin): the account is verified either way.
        setStatus(extractApiError(err)?.message === 'EMAIL_ALREADY_VERIFIED' ? 'success' : 'error')
      })
  }, [token, signIn])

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
        ? home
          ? t('auth.verifySignedInDescription')
          : t('auth.verifySuccessDescription')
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
            <Link
              to={home ?? '/auth/login'}
              replace={!!home}
              className={cn(buttonVariants(), 'w-full')}
            >
              {home ? t('auth.verifyContinue') : t('auth.loginLink')}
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
