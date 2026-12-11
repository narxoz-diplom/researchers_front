/** Mirrors GET /admin/stats/overview. Days are local (UTC+5) calendar days. */
export const STATS_PERIODS = [7, 30, 90, 365] as const
export type StatsPeriod = (typeof STATS_PERIODS)[number]

export interface DailySignups {
  date: string
  signups: number
  /** All accounts at the end of that day. */
  total: number
}

export interface DailyViews {
  date: string
  views: number
  viewers: number
}

export interface TopCourse {
  id: string
  title: string
  views: number
  viewers: number
}

export interface StatsOverview {
  periodDays: number
  from: string
  to: string
  users: {
    total: number
    verified: number
    subscribers: number
    authors: number
    admins: number
    newInPeriod: number
    newInPreviousPeriod: number
    daily: DailySignups[]
  }
  views: {
    total: number
    inPeriod: number
    inPreviousPeriod: number
    viewersInPeriod: number
    trackingSince: string | null
    daily: DailyViews[]
    topCourses: TopCourse[]
  }
}
