import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FileSearch, FileText, Loader2, Lock, Send, Upload } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { AiReviewCard } from '@/features/article-check/components/AiReviewCard'
import { CheckReport } from '@/features/article-check/components/CheckReport'
import { ReferenceCheckCard } from '@/features/article-check/components/ReferenceCheckCard'
import { runChecks } from '@/features/article-check/checks'
import { ARTICLE_FILE_ACCEPT, ExtractError, extractArticleText } from '@/features/article-check/extract'
import { parseManuscript } from '@/features/article-check/manuscript'
import {
  ARTICLE_TYPES,
  type ArticleType,
  type CheckResult,
  type ExtractedText,
  type Manuscript,
} from '@/features/article-check/types'
import { RESEARCH_WORK_PATH } from './sections'

const BASE = 'research.articleCheck'
const PATH = '/research-services/article-check'
const MIN_PASTED_CHARS = 500

interface Report {
  id: number
  manuscript: Manuscript
  checks: CheckResult[]
  articleType: ArticleType
}

/** «Мақаланы тексеру»: what an editor of a Scopus journal would stumble on, before it is sent. */
export function ArticleCheckPage() {
  const { t } = useTranslation()
  const [source, setSource] = useState<'file' | 'text'>('file')
  const [file, setFile] = useState<File | null>(null)
  const [pasted, setPasted] = useState('')
  const [articleType, setArticleType] = useState<ArticleType>('quantitative')
  const [maxWords, setMaxWords] = useState('')
  const [maxAbstractWords, setMaxAbstractWords] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)

  const choose = (chosen: File | undefined) => {
    if (!chosen) return
    setFile(chosen)
    setError(null)
  }

  const handleDrop = (event: DragEvent) => {
    event.preventDefault()
    setIsDragging(false)
    choose(event.dataTransfer.files[0])
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (source === 'file' && !file) return setError('noFile')
    if (source === 'text' && pasted.trim().length < MIN_PASTED_CHARS) return setError('shortText')

    setError(null)
    setIsChecking(true)
    try {
      const extracted: ExtractedText = source === 'file' && file ? await extractArticleText(file) : { text: pasted }
      const manuscript = parseManuscript(extracted)
      const checks = runChecks(manuscript, articleType, {
        maxWords: toLimit(maxWords),
        maxAbstractWords: toLimit(maxAbstractWords),
      })
      setReport({ id: Date.now(), manuscript, checks, articleType })
      requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (caught) {
      setError(caught instanceof ExtractError ? caught.code : 'broken')
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="flex flex-col gap-12 pb-16">
      <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-primary">
            <FileSearch className="h-3.5 w-3.5" />
            {t(`${BASE}.badge`)}
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">{t(`${BASE}.title`)}</h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{t(`${BASE}.subtitle`)}</p>
        </div>
      </section>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-8"
      >
        <div
          role="group"
          aria-label={t(`${BASE}.sourceLabel`)}
          className="grid w-full max-w-md grid-cols-2 gap-1 rounded-lg border p-1"
        >
          {(['file', 'text'] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={source === item}
              onClick={() => {
                setSource(item)
                setError(null)
              }}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                source === item ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
              )}
            >
              {t(`${BASE}.source.${item}`)}
            </button>
          ))}
        </div>

        {source === 'file' ? (
          <div>
            <input
              ref={fileInput}
              type="file"
              accept={ARTICLE_FILE_ACCEPT}
              aria-label={t(`${BASE}.choose`)}
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                choose(event.target.files?.[0])
                event.target.value = ''
              }}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              onDragOver={(event) => {
                event.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                'flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors hover:border-primary/50 hover:bg-primary/5',
                isDragging && 'border-primary bg-primary/10',
              )}
            >
              {file ? <FileText className="h-8 w-8 text-primary" /> : <Upload className="h-8 w-8 text-primary" />}
              <span className="max-w-full break-words font-semibold">{file ? file.name : t(`${BASE}.choose`)}</span>
              <span className="text-sm text-muted-foreground">{t(file ? `${BASE}.change` : `${BASE}.formats`)}</span>
            </button>
          </div>
        ) : (
          <Textarea
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            placeholder={t(`${BASE}.pastePlaceholder`)}
            aria-label={t(`${BASE}.source.text`)}
            className="max-h-96 min-h-56"
          />
        )}

        <div>
          <p className="text-sm font-semibold">{t(`${BASE}.typeLabel`)}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {ARTICLE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={articleType === type}
                onClick={() => setArticleType(type)}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-left transition-colors',
                  articleType === type ? 'border-primary bg-primary/10' : 'hover:bg-muted',
                )}
              >
                <span className="block text-sm font-semibold">{t(`${BASE}.types.${type}.title`)}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{t(`${BASE}.types.${type}.hint`)}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold">{t(`${BASE}.limitsTitle`)}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.limitsHint`)}</p>
          <div className="mt-3 grid gap-4 sm:max-w-xl sm:grid-cols-2">
            <LimitField
              id="max-words"
              label={t(`${BASE}.maxWords`)}
              placeholder="8000"
              value={maxWords}
              onChange={setMaxWords}
            />
            <LimitField
              id="max-abstract-words"
              label={t(`${BASE}.maxAbstractWords`)}
              placeholder="250"
              value={maxAbstractWords}
              onChange={setMaxAbstractWords}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t(`${BASE}.errors.${error}`)}
          </p>
        )}

        <div className="flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={isChecking} className="shrink-0 gap-2">
            {isChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSearch className="h-4 w-4" />}
            {t(isChecking ? `${BASE}.checking` : `${BASE}.submit`)}
          </Button>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t(`${BASE}.privacy`)}
          </p>
        </div>
      </form>

      {report && (
        <div ref={results} key={report.id} className="flex scroll-mt-24 flex-col gap-8">
          <section>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(`${BASE}.resultTitle`)}</h2>
            {report.manuscript.title && <p className="mt-2 break-words font-medium">{report.manuscript.title}</p>}
            <p className="mt-1 text-sm text-muted-foreground">
              {t(`${BASE}.resultMeta`, {
                language: t(`${BASE}.languages.${report.manuscript.language}`),
                words: report.manuscript.wordCount,
                references: report.manuscript.references.length,
              })}
            </p>
            <div className="mt-6">
              <CheckReport checks={report.checks} />
            </div>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">{t(`${BASE}.rulesNote`)}</p>
          </section>
          <ReferenceCheckCard references={report.manuscript.references} />
          <AiReviewCard text={report.manuscript.fullText} articleType={report.articleType} path={PATH} />
        </div>
      )}

      <section>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(`${BASE}.tipsTitle`)}</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {(['journal', 'guidelines', 'letter'] as const).map((tip) => (
            <div key={tip} className="rounded-2xl border bg-card p-6">
              <h3 className="font-semibold">{t(`${BASE}.tips.${tip}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(`${BASE}.tips.${tip}.text`)}</p>
              {tip === 'journal' && (
                <a
                  href="https://www.scopus.com/sources"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
                >
                  scopus.com/sources
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border bg-muted/40 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{t(`${BASE}.ctaTitle`)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t(`${BASE}.ctaText`)}</p>
        </div>
        <Link
          to={`${RESEARCH_WORK_PATH}?service=other#research-request-form`}
          className={cn(buttonVariants(), 'shrink-0 gap-2')}
        >
          <Send className="h-4 w-4" />
          {t(`${BASE}.ctaButton`)}
        </Link>
      </section>
    </div>
  )
}

function LimitField({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        className="h-10"
      />
    </div>
  )
}

function toLimit(value: string): number | undefined {
  const limit = Number(value)
  return limit >= 50 ? limit : undefined
}
