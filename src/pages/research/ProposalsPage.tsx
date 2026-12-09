import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Download, ExternalLink, FileText, Send } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  COMMERCIAL_PROPOSALS,
  type CommercialProposal,
  type ProposalFile,
} from '@/features/research-services/proposals'
import { RESEARCH_WORK_PATH } from './sections'

/** «Коммерциялық ұсыныстар»: ready proposals to download, and a way to ask for one. */
export function ProposalsPage() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-12 pb-16">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{t('research.proposals.title')}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t('research.proposals.subtitle')}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        {COMMERCIAL_PROPOSALS.map((proposal) => (
          <ProposalCard key={proposal.id} proposal={proposal} />
        ))}
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border bg-muted/40 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{t('research.proposals.customTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('research.proposals.customText')}</p>
        </div>
        <Link
          to={`${RESEARCH_WORK_PATH}?service=other#research-request-form`}
          className={cn(buttonVariants(), 'shrink-0 gap-2')}
        >
          <Send className="h-4 w-4" />
          {t('research.proposals.customCta')}
        </Link>
      </section>
    </div>
  )
}

function ProposalCard({ proposal }: { proposal: CommercialProposal }) {
  const { t, i18n } = useTranslation()
  const base = `research.proposals.items.${proposal.id}`
  const facts = t(`${base}.facts`, { returnObjects: true }) as { label: string; value: string }[]
  const includes = t(`${base}.includes`, { returnObjects: true }) as string[]
  // The version in the reader's language first.
  const files = [...proposal.files].sort(
    (a, b) => Number(b.language === i18n.language) - Number(a.language === i18n.language),
  )

  return (
    <article className="grid gap-6 rounded-2xl border bg-card p-6 shadow-sm lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10 sm:p-8">
      <div>
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileText className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{t(`${base}.kind`)}</p>
            <h2 className="mt-1 text-xl font-semibold leading-snug sm:text-2xl">{t(`${base}.title`)}</h2>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t(`${base}.description`)}</p>

        <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t('research.proposals.includes')}
        </p>
        <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
          {includes.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-5">
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted/40 p-4 text-sm">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-muted-foreground">{fact.label}</dt>
              <dd className="mt-0.5 font-semibold">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-col gap-4">
          {files.map((file) => (
            <ProposalFileActions key={file.file} file={file} labelled={files.length > 1} />
          ))}
        </div>
      </div>
    </article>
  )
}

/** Download and open buttons for one language version of a proposal. */
function ProposalFileActions({ file, labelled }: { file: ProposalFile; labelled: boolean }) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-2">
      {labelled && <p className="text-sm font-semibold">{t(`research.proposals.versions.${file.language}`)}</p>}
      <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
        <a href={file.file} download={file.downloadName} className={cn(buttonVariants(), 'gap-2')}>
          <Download className="h-4 w-4" />
          {t('research.proposals.download')}
        </a>
        <a
          href={file.file}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: 'outline' }), 'gap-2')}
        >
          <ExternalLink className="h-4 w-4" />
          {t('research.proposals.open')}
        </a>
      </div>
      <p className="text-xs text-muted-foreground">
        {t('research.proposals.fileInfo', {
          size: file.sizeKb,
          language: t(`research.proposals.documentLanguages.${file.language}`),
        })}
      </p>
    </div>
  )
}
