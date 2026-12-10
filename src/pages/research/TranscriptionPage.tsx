import { useTranslation } from 'react-i18next'
import { AudioLines, Check, Clock, GraduationCap, Languages, Send, ShieldCheck, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TranscriptionRequestForm } from '@/features/research-services/components/TranscriptionRequestForm'
import {
  formatTenge,
  TRANSCRIPTION_DOCTORAL_DISCOUNT,
  TRANSCRIPTION_HARD_AUDIO_MARKUP,
  TRANSCRIPTION_MIN_ORDER,
  TRANSCRIPTION_PRICE_PER_MINUTE,
  TRANSCRIPTION_PRICE_ROWS,
  TRANSCRIPTION_URGENT_MARKUP,
} from '@/features/research-services/transcription'

const FORM_ID = 'transcription-form'
const FEATURES = [
  { id: 'languages', icon: Languages },
  { id: 'speakers', icon: Users },
  { id: 'speed', icon: Clock },
  { id: 'privacy', icon: ShieldCheck },
] as const
const STEPS = ['link', 'estimate', 'payment', 'text'] as const

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/** «Стенограмма»: text of any audio or video in Kazakh or Russian, ordered by link. */
export function TranscriptionPage() {
  const { t, i18n } = useTranslation()
  const percent = (share: number) => `+${Math.round(share * 100)}%`
  const doctoralPercent = Math.round(TRANSCRIPTION_DOCTORAL_DISCOUNT * 100)

  return (
    <div className="flex flex-col gap-16 pb-16 sm:gap-20">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="mb-4 inline-flex items-center rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground shadow-sm">
            {t('research.transcription.badge')}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{t('research.transcription.title')}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t('research.transcription.subtitle')}
          </p>
          <button
            type="button"
            onClick={() => scrollTo('transcription-prices')}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
          >
            <GraduationCap className="h-4 w-4" />
            {t('research.transcription.doctoral.badge', { percent: doctoralPercent })}
          </button>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" className="gap-2" onClick={() => scrollTo(FORM_ID)}>
              <Send className="h-4 w-4" />
              {t('research.transcription.ctaOrder')}
            </Button>
            <Button size="lg" variant="outline" onClick={() => scrollTo('transcription-prices')}>
              {t('research.transcription.ctaPrices')}
            </Button>
          </div>
        </div>

        <div className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ id, icon: Icon }) => (
            <div key={id} className="rounded-2xl border bg-card/80 p-4 backdrop-blur-sm">
              <Icon className="h-5 w-5 text-primary" />
              <p className="mt-3 font-semibold">{t(`research.transcription.features.${id}.title`)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(`research.transcription.features.${id}.description`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t('research.transcription.materialsTitle')}
          </h2>
          <p className="mt-2 text-muted-foreground">{t('research.transcription.materialsSubtitle')}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {(t('research.transcription.materials', { returnObjects: true }) as string[]).map((item) => (
              <li key={item} className="rounded-full border bg-card px-3.5 py-1.5 text-sm">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border bg-card p-6">
          <h3 className="text-lg font-semibold">{t('research.transcription.resultTitle')}</h3>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            {(t('research.transcription.result', { returnObjects: true }) as string[]).map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <AudioLines className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t('research.transcription.qualityNote')}</span>
          </p>
        </div>
      </section>

      <section id="transcription-prices" className="scroll-mt-24">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('research.transcription.pricesTitle')}</h2>
        <p className="mt-2 max-w-3xl text-muted-foreground">{t('research.transcription.pricesSubtitle')}</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {TRANSCRIPTION_PRICE_ROWS.map((lang) => (
            <div key={lang} className="rounded-2xl border bg-card p-6 text-center shadow-sm">
              <p className="text-sm font-medium text-muted-foreground">
                {t(`research.transcription.priceLanguages.${lang}`)}
              </p>
              <p className="mt-3 text-3xl font-bold tracking-tight">
                {formatTenge(TRANSCRIPTION_PRICE_PER_MINUTE[lang], i18n.language)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t('research.transcription.perMinute')}</p>
            </div>
          ))}
        </div>

        <dl className="mt-6 grid gap-3 rounded-2xl border bg-muted/30 p-5 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">{t('research.transcription.extras.urgent')}</dt>
            <dd className="mt-0.5 font-semibold">{percent(TRANSCRIPTION_URGENT_MARKUP)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('research.transcription.extras.hardAudio')}</dt>
            <dd className="mt-0.5 font-semibold">{percent(TRANSCRIPTION_HARD_AUDIO_MARKUP)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('research.transcription.extras.minOrder')}</dt>
            <dd className="mt-0.5 font-semibold">{formatTenge(TRANSCRIPTION_MIN_ORDER, i18n.language)}</dd>
          </div>
        </dl>
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-300/60 bg-emerald-50 p-5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <GraduationCap className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-semibold text-emerald-900 dark:text-emerald-200">
              {t('research.transcription.doctoral.title', { percent: doctoralPercent })}
            </p>
            <p className="mt-1 text-sm text-emerald-900/80 dark:text-emerald-200/80">
              {t('research.transcription.doctoral.description')}
            </p>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{t('research.transcription.priceNote')}</p>
      </section>

      <section>
        <h2 className="mb-8 text-2xl font-semibold tracking-tight sm:text-3xl">{t('research.page.stepsTitle')}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step} className="rounded-2xl border bg-card p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <p className="mt-4 font-semibold">{t(`research.transcription.steps.${step}.title`)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(`research.transcription.steps.${step}.description`)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section id={FORM_ID} className="scroll-mt-24 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('research.transcription.formTitle')}</h2>
          <p className="mt-3 text-muted-foreground">{t('research.transcription.formSubtitle')}</p>
          <ul className="mt-6 flex flex-col gap-3 text-sm">
            {(t('research.transcription.formTips', { returnObjects: true }) as string[]).map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
        <TranscriptionRequestForm />
      </section>
    </div>
  )
}
