import { AlertTriangle } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/features/journal-finder/useJournalText'
import type { TableProfile } from '../types'
import { useLabFile } from '../useLabFile'
import { LAB, useLabText } from '../useLabText'

const BASE = `${LAB}.files`

/** What is in the file: structure, gaps, outliers and personal data, before any analysis. */
export function FileProfile({ id, userId }: { id: string; userId: string }) {
  const { t, errorText } = useLabText()
  const { data, error } = useLabFile(userId, id)
  if (error) return <p className="mt-4 text-sm text-destructive">{errorText(error)}</p>
  if (!data) return <Skeleton className="mt-4 h-40 rounded-xl" />
  const { profile } = data

  if (profile.kind === 'text') {
    return (
      <div className="mt-4 rounded-xl border p-4 text-sm">
        <p className="font-medium">{t(`${BASE}.words`, { words: formatNumber(profile.words) })}</p>
        <p className="mt-2 line-clamp-4 whitespace-pre-line text-muted-foreground">{profile.preview}</p>
      </div>
    )
  }
  return <TableView profile={profile} />
}

function TableView({ profile }: { profile: TableProfile }) {
  const { t } = useLabText()
  const personal = profile.columns.filter((column) => column.personal)
  const facts = [
    ['rows', profile.rows],
    ['columns', profile.columns.length],
    ['missing', profile.missingCells],
    ['duplicates', profile.duplicates],
  ] as const

  return (
    <div className="mt-4 flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {facts.map(([name, value]) => (
          <div key={name} className="rounded-xl bg-muted/50 px-3 py-2">
            <dt className="text-xs text-muted-foreground">{t(`${BASE}.facts.${name}`)}</dt>
            <dd className="text-lg font-semibold tabular-nums">{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
      {personal.length > 0 && (
        <p className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          {t(`${BASE}.personal`, { columns: personal.map(({ name }) => name).join(', ') })}
        </p>
      )}
      <details className="rounded-xl border">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">{t(`${BASE}.structure`)}</summary>
        <div className="max-h-80 overflow-auto border-t">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-muted">
              <tr>
                {(['name', 'type', 'missing', 'values', 'outliers'] as const).map((name) => (
                  <th key={name} className="whitespace-nowrap px-3 py-2 font-medium">
                    {t(`${BASE}.table.${name}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {profile.columns.map((column) => (
                <tr key={column.name} className="border-t">
                  <td className="px-3 py-2 font-medium">
                    {column.name}
                    {column.label && <span className="block font-normal text-muted-foreground">{column.label}</span>}
                  </td>
                  <td className="px-3 py-2">{t(`${BASE}.types.${column.type}`)}</td>
                  <td className="px-3 py-2 tabular-nums">{column.missing}</td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                    {column.type === 'numeric' && !column.personal && column.min !== undefined
                      ? `${formatNumber(column.min)} – ${formatNumber(column.max ?? 0)}`
                      : t(`${BASE}.unique`, { total: column.unique })}
                  </td>
                  <td className="px-3 py-2 tabular-nums">{column.outliers ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
