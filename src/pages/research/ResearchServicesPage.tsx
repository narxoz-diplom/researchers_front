import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check, FileText, GraduationCap, Send, Sparkles } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ResearchRequestForm } from '@/features/research-services/components/ResearchRequestForm'
import {
  isResearchRequestServiceId,
  RESEARCH_SERVICE_GROUPS,
  RESEARCH_SERVICES,
  type ResearchRequestServiceId,
  type ResearchService,
} from '@/features/research-services/services'

const FORM_ID = 'research-request-form'
const STEPS = ['request', 'call', 'proposal', 'research', 'report'] as const
const BENEFITS = [
  { id: 'experts', icon: GraduationCap },
  { id: 'methods', icon: Sparkles },
  { id: 'report', icon: FileText },
] as const

function scrollToForm() {
  document.getElementById(FORM_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/** «Зерттеу жұмыстарын жүргізу»: research services built on the platform's courses, and a request form. */
export function ResearchServicesPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const fromLink = params.get('service')
  const [serviceId, setServiceId] = useState<ResearchRequestServiceId | ''>(
    isResearchRequestServiceId(fromLink) ? fromLink : '',
  )
  const { hash } = useLocation()

  // The landing page links straight to the form: the router does not scroll to anchors.
  useEffect(() => {
    if (hash === `#${FORM_ID}`) scrollToForm()
  }, [hash])

  function requestService(id: ResearchRequestServiceId) {
    setServiceId(id)
    scrollToForm()
  }

  return (
    <div className="flex flex-col gap-16 pb-16 sm:gap-20">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-12 sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="mb-4 inline-flex items-center rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground shadow-sm">
            {t('research.page.badge')}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{t('research.page.title')}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t('research.page.subtitle')}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" className="gap-2" onClick={scrollToForm}>
              <Send className="h-4 w-4" />
              {t('research.page.ctaRequest')}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() =>
                document.getElementById('research-services-list')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              {t('research.page.ctaServices')}
            </Button>
          </div>
        </div>

        <div className="relative mt-10 grid gap-4 sm:grid-cols-3">
          {BENEFITS.map(({ id, icon: Icon }) => (
            <div key={id} className="rounded-2xl border bg-card/80 p-4 backdrop-blur-sm">
              <Icon className="h-5 w-5 text-primary" />
              <p className="mt-3 font-semibold">{t(`research.page.benefits.${id}.title`)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(`research.page.benefits.${id}.description`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="research-services-list" className="scroll-mt-24 flex flex-col gap-12">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('research.page.servicesTitle')}</h2>
          <p className="mt-2 text-muted-foreground">{t('research.page.servicesSubtitle')}</p>
        </div>
        {RESEARCH_SERVICE_GROUPS.map((group) => (
          <div key={group} id={`research-services-${group}`} className="scroll-mt-24">
            <div className="mb-5 max-w-3xl">
              <h3 className="text-xl font-semibold tracking-tight">{t(`research.groups.${group}.title`)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t(`research.groups.${group}.description`)}</p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              {RESEARCH_SERVICES.filter((s) => s.group === group).map((service) => (
                <ServiceCard key={service.id} service={service} onRequest={() => requestService(service.id)} />
              ))}
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-8 text-2xl font-semibold tracking-tight sm:text-3xl">{t('research.page.stepsTitle')}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, index) => (
            <li key={step} className="rounded-2xl border bg-card p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <p className="mt-4 font-semibold">{t(`research.page.steps.${step}.title`)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t(`research.page.steps.${step}.description`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id={FORM_ID} className="scroll-mt-24 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('research.page.formTitle')}</h2>
          <p className="mt-3 text-muted-foreground">{t('research.page.formSubtitle')}</p>
          <ul className="mt-6 flex flex-col gap-3 text-sm">
            {(t('research.page.formTips', { returnObjects: true }) as string[]).map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
        <ResearchRequestForm serviceId={serviceId} onServiceChange={setServiceId} />
      </section>
    </div>
  )
}

function ServiceCard({ service, onRequest }: { service: ResearchService; onRequest: () => void }) {
  const { t } = useTranslation()
  const Icon = service.icon
  const base = `research.services.${service.id}`
  const includes = t(`${base}.includes`, { returnObjects: true }) as string[]

  return (
    <article className="flex flex-col rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold leading-snug">{t(`${base}.title`)}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t(`${base}.description`)}</p>
        </div>
      </div>

      <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t('research.page.includes')}
      </p>
      <ul className="mt-2 flex flex-col gap-1.5 text-sm">
        {includes.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 rounded-lg bg-muted/50 p-3 text-sm">
        <span className="font-medium">{t('research.page.result')}: </span>
        {t(`${base}.result`)}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        <Button size="sm" className="gap-1.5" onClick={onRequest}>
          <Send className="h-3.5 w-3.5" />
          {t('research.page.requestService')}
        </Button>
        <Link
          to={`/catalog?category=${service.courseCategory}`}
          className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }), 'gap-1.5')}
        >
          {t('research.page.relatedCourses')}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  )
}
