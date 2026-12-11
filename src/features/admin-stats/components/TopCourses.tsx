import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TopCourse } from '../types'
import { formatCount } from '../chart-utils'

/** Courses ranked by views: name, a thin bar on a shared scale and the number at its tip. */
export function TopCourses({ courses }: { courses: TopCourse[] }) {
  const { t, i18n } = useTranslation()
  const max = Math.max(1, ...courses.map((c) => c.views))

  return (
    <ol className="flex flex-col gap-3">
      {courses.map((course) => (
        <li
          key={course.id}
          title={`${course.title}: ${course.views} ${t('admin.dashboard.viewsUnit')}, ${course.viewers} ${t('admin.dashboard.viewersUnit')}`}
        >
          <Link to={`/courses/${course.id}`} className="block truncate text-sm hover:text-primary">
            {course.title}
          </Link>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-2 flex-1">
              <div
                className="h-2 rounded-r bg-primary"
                style={{ width: `${Math.max(1, (course.views / max) * 100)}%` }}
              />
            </div>
            <span className="w-24 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
              <span className="font-semibold text-foreground">{formatCount(course.views, i18n.language)}</span>
              {' · '}
              {t('admin.dashboard.viewersShort', { count: course.viewers })}
            </span>
          </div>
        </li>
      ))}
    </ol>
  )
}
