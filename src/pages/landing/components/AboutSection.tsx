import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, GraduationCap, Languages, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useFounders } from '@/features/founders/hooks/useFounders'
import type { Founder } from '@/features/founders/types'
import { AboutPortraitVideoCard } from './AboutPortraitVideoCard'
import { AboutVideoModal } from './AboutVideoModal'

const PORTAL_ICONS = [GraduationCap, Languages, Wallet]

interface AboutPart {
  title: string
  description: string
  points: string[]
}

function AboutSkeleton() {
  return (
    <div className="grid gap-10 sm:grid-cols-3 sm:gap-6 lg:gap-10">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-5">
          <Skeleton className="aspect-[9/16] w-full max-w-[220px] rounded-2xl" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-16 w-full" />
        </div>
      ))}
    </div>
  )
}

export function AboutSection() {
  const { t } = useTranslation()
  const { data: founders, isLoading } = useFounders()
  const [selected, setSelected] = useState<Founder | null>(null)
  const navigate = useNavigate()

  const fallbackParts = t('landing.about.parts', { returnObjects: true }) as AboutPart[]
  const portalHighlights = t('landing.portal.highlights', { returnObjects: true }) as {
    title: string
    text: string
  }[]

  const columns = useMemo(() => {
    const fromApi = (founders ?? [])
      .filter((f) => f.isPublished)
      .sort((a, b) => a.orderNumber - b.orderNumber)
      .slice(0, 3)

    if (fromApi.length > 0) {
      return fromApi.map((founder) => ({ kind: 'founder' as const, founder }))
    }

    return fallbackParts.map((part) => ({ kind: 'fallback' as const, part }))
  }, [founders, fallbackParts])

  return (
    <section id="about" className="scroll-mt-24 lg:scroll-mt-40">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t('landing.portal.title')}
        </h2>
        <p className="mx-auto mt-4 max-w-3xl leading-relaxed text-muted-foreground">
          {t('landing.portal.description')}
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {portalHighlights.map((item, index) => {
            const Icon = PORTAL_ICONS[index % PORTAL_ICONS.length]
            return (
              <div
                key={item.title}
                className="flex flex-col items-center gap-2 rounded-2xl border bg-card p-5 shadow-sm"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </div>
            )
          })}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="mb-12 mt-20 text-center"
      >
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t('landing.about.title')}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
          {t('landing.about.description')}
        </p>
      </motion.div>

      {isLoading && <AboutSkeleton />}

      {!isLoading && (
        <div className="grid gap-12 sm:grid-cols-3 sm:gap-6 lg:gap-10">
          {columns.map((column, index) => {
            const isFounder = column.kind === 'founder'
            const founder = isFounder ? column.founder : undefined
            const part = !isFounder ? column.part : undefined
            const title = founder?.fullName ?? part?.title ?? ''
            const subtitle = founder?.position
            const description = founder?.description ?? part?.description ?? ''
            const points = !founder ? (part?.points ?? []) : []

            return (
              <motion.div
                key={founder?.id ?? part?.title ?? index}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="flex flex-col items-center gap-5 text-center"
              >
                <AboutPortraitVideoCard
                  index={index}
                  video={
                    founder
                      ? {
                          id: founder.id,
                          videoUrl: founder.videoUrl,
                          previewUrl: founder.previewUrl,
                          label: founder.fullName,
                        }
                      : undefined
                  }
                  onOpen={() => {
                    if (!founder) return
                    // With a video the card plays it; otherwise it opens the personal page.
                    if (founder.videoUrl) setSelected(founder)
                    else navigate(`/founders/${founder.id}`)
                  }}
                />

                <div className="flex w-full flex-col gap-3 px-1">
                  <h3 className="text-lg font-semibold">
                    {founder ? (
                      <Link to={`/founders/${founder.id}`} className="hover:text-primary">
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                  </h3>
                  {subtitle && <p className="text-sm font-medium text-primary">{subtitle}</p>}
                  <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
                  {founder && (
                    <Link
                      to={`/founders/${founder.id}`}
                      className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      {t('landing.about.readMore')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  {points.length > 0 && (
                    <ul className="flex flex-col gap-1.5 text-left">
                      {points.map((point) => (
                        <li key={point} className="flex items-start gap-2 text-sm text-foreground">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      <AboutVideoModal
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.fullName ?? ''}
        subtitle={selected?.position}
        description={selected?.description}
        videoUrl={selected?.videoUrl}
        profileUrl={selected?.profileUrl}
        profileLabel={t('landing.about.profileLink')}
      />
    </section>
  )
}
