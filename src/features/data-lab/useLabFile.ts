import { useQuery } from '@tanstack/react-query'
import { dataLabApi, dataLabKeys } from './api'

/** A file never changes: cleaning makes a new one. */
export const useLabFile = (userId: string, id: string | undefined) =>
  useQuery({
    queryKey: dataLabKeys.file(userId, id ?? ''),
    queryFn: () => dataLabApi.file(id ?? ''),
    enabled: !!id,
    staleTime: Infinity,
  })
