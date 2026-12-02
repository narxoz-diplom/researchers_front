import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/shared/ui/ErrorState'

const RELOAD_FLAG = 'route-error-reloaded'

/** After a deploy, an open tab may ask for chunks that no longer exist. */
function isStaleChunk(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
    message,
  )
}

/** Shown instead of React Router's developer screen when a page crashes. */
export function RouteError() {
  const { t } = useTranslation()
  const error = useRouteError()
  const stale = isStaleChunk(error)

  useEffect(() => {
    console.error(error)
    // One automatic reload picks up the new build; never loop.
    if (stale) {
      try {
        if (!sessionStorage.getItem(RELOAD_FLAG)) {
          sessionStorage.setItem(RELOAD_FLAG, '1')
          window.location.reload()
        }
      } catch {
        /* storage unavailable: the reload button below still works */
      }
    }
  }, [error, stale])

  const detail = error instanceof Error ? error.message : undefined

  return (
    <div className="mx-auto max-w-lg px-4">
      <ErrorState
        message={stale ? t('errors.newVersion') : t('errors.pageCrashed')}
        onRetry={() => {
          try {
            sessionStorage.removeItem(RELOAD_FLAG)
          } catch {
            /* ignore */
          }
          window.location.reload()
        }}
      />
      <div className="-mt-12 flex flex-col items-center gap-3 pb-16 text-center">
        <Button variant="ghost" size="sm" render={<Link to="/catalog" />}>
          {t('errors.toCatalog')}
        </Button>
        {detail && <p className="text-xs text-muted-foreground/70">{detail}</p>}
      </div>
    </div>
  )
}
