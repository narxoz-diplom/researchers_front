import { api } from '@/shared/api/axios'
import { API } from '@/shared/api/endpoints'
import type { StatsOverview, StatsPeriod } from './types'

export const adminStatsApi = {
  overview: (days: StatsPeriod) =>
    api.get<StatsOverview>(API.adminStats.overview, { params: { days } }).then((r) => r.data),

  /** Counts an opening of a course page; failures never bother the reader. */
  recordCourseView: (courseId: string) =>
    api.post(API.courses.view(courseId)).then(
      () => undefined,
      () => undefined,
    ),
}
