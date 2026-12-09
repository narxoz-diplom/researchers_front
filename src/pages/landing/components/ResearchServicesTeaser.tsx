import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  FEATURED_RESEARCH_SERVICE_IDS,
  RESEARCH_SERVICES,
} from '@/features/research-services/services'

/** Landing block: a few research services and a way to the full page with the form. */
export function ResearchServicesTeaser() {
  const { t } = useTranslation()
  const featured = RESEARCH_SERVICES.filter((s) => FEATURED_RESEARCH_SERVICE_IDS.includes(s.id))

  return (
    <section id="services" className="scroll-mt-24">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('research.teaser.title')}</h2>
          <p className="mt-2 text-muted-foreground">{t('research.teaser.subtitle')}</p>
        </div>
        <Link to="/research-services" className={cn(buttonVariants({ variant: 'outline' }), 'w-fit gap-2')}>
          {t('research.teaser.allServices')}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map(({ id, icon: Icon }) => (
          <Link
            key={id}
            to={`/research-services/research?service=${id}`}
            className="group flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <p className="mt-4 font-semibold leading-snug">{t(`research.services.${id}.title`)}</p>
            <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
              {t(`research.services.${id}.description`)}
            </p>
            <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-primary">
              {t('research.teaser.more')}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm sm:text-base">{t('research.teaser.cta')}</p>
        <Link to="/research-services/research#research-request-form" className={cn(buttonVariants(), 'shrink-0 gap-2')}>
          {t('research.teaser.leaveRequest')}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}
