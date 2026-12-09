import { Link, Navigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { RESEARCH_SECTIONS, RESEARCH_WORK_PATH } from './sections'

/** «Зерттеу қызметтері»: its parts, each opening a page of its own. */
export function ResearchHubPage() {
  const { t } = useTranslation()
  const { search, hash } = useLocation()

  // Old links (`?service=…`, `#research-request-form`) point at the research form.
  if (search.includes('service=') || hash === '#research-request-form') {
    return <Navigate to={`${RESEARCH_WORK_PATH}${search}${hash}`} replace />
  }

  return (
    <div className="flex flex-col gap-10 pb-16 pt-6 sm:pt-10">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{t('research.hub.title')}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{t('research.hub.subtitle')}</p>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {RESEARCH_SECTIONS.map(({ id, path, icon: Icon }) => (
          <Link
            key={id}
            to={path}
            className="group flex flex-col rounded-2xl border bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-xl font-semibold leading-snug">{t(`research.sections.${id}.title`)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t(`research.sections.${id}.description`)}
            </p>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-primary">
              {t(`research.sections.${id}.cta`)}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </section>
    </div>
  )
}
