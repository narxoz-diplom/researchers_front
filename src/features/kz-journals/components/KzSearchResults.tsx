import { useTranslation } from 'react-i18next'
import { FileSpreadsheet, FileText, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { downloadXlsx, printTable } from '@/features/journal-finder/export'
import type { KzSearch } from '../types'
import { useKzJournalText } from '../useKzJournalText'
import { KzJournalCard } from './KzJournalCard'

const BASE = 'research.kzJournals.results'
const SHARED = 'research.journalFinder.results'

interface Props {
  search: KzSearch
  favorites: Set<string>
  onFavorite: (journalId: string, isFavorite: boolean) => void
}

export function KzSearchResults({ search, favorites, onFavorite }: Props) {
  const { t } = useTranslation()
  const { toTable } = useKzJournalText()
  const { input, matches, isPro, total } = search
  const hidden = isPro ? 0 : total - matches.length

  const exportXlsx = () =>
    downloadXlsx(toTable(search), `kz-journals-${search.createdAt.slice(0, 10)}.xlsx`).catch(() =>
      toast.error(t(`${SHARED}.exportFailed`)),
    )

  return (
    <section className="flex flex-col gap-4" aria-live="polite">
      <div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(`${SHARED}.title`)}</h2>
        {input.title && <p className="mt-2 break-words font-medium">{input.title}</p>}
        <p className="mt-1 text-sm text-muted-foreground">{t(`${SHARED}.total`, { total })}</p>
      </div>
      {matches.length === 0 ? (
        <p className="rounded-2xl border bg-card p-6 text-sm leading-relaxed">{t(`${BASE}.empty`)}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {isPro ? (
              <>
                <Button type="button" variant="outline" className="gap-2" onClick={() => void exportXlsx()}>
                  <FileSpreadsheet className="h-4 w-4" />
                  Excel
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  title={t(`${SHARED}.pdfHint`)}
                  onClick={() => printTable(toTable(search))}
                >
                  <FileText className="h-4 w-4" />
                  PDF
                </Button>
              </>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Lock className="h-4 w-4 shrink-0" />
                {t(`${BASE}.proTools`)}
              </p>
            )}
          </div>
          {matches.map(({ journal, score, reason }) => (
            <KzJournalCard
              key={journal.id}
              journal={journal}
              score={score}
              reason={reason}
              isFavorite={favorites.has(journal.id)}
              onFavorite={(isFavorite) => onFavorite(journal.id, isFavorite)}
            />
          ))}
        </>
      )}
      {hidden > 0 && (
        <p className="flex items-start gap-2 rounded-2xl border border-dashed bg-muted/30 p-5 text-sm leading-relaxed">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          {t(`${SHARED}.more`, { hidden })}
        </p>
      )}
    </section>
  )
}
