import { Link, NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RESEARCH_SECTIONS } from './sections'

/** Switcher between the «Зерттеу қызметтері» pages, above each of them. */
export function ResearchSectionLayout() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-6 pt-6 sm:pt-8">
      <div className="flex flex-col gap-3">
        <Link
          to="/research-services"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          {t('research.hub.title')}
        </Link>
        <nav
          aria-label={t('research.hub.title')}
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap"
        >
          {RESEARCH_SECTIONS.map(({ id, path, icon: Icon }) => (
            <NavLink
              key={id}
              to={path}
              className={({ isActive }) =>
                cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
                )
              }
            >
              <Icon className="h-4 w-4" />
              {t(`research.sections.${id}.title`)}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  )
}
