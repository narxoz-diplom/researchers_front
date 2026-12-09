import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { ALL_NAV_ITEMS, scrollToSection, type LandingNavItem } from './landing-nav'

type Variant = 'pills' | 'menu'

/** A menu entry: a link when the item has a page of its own, otherwise a scroll to its section. */
function NavEntry({
  item,
  className,
  onNavigate,
  children,
}: {
  item: LandingNavItem
  className: string
  onNavigate?: () => void
  children: ReactNode
}) {
  if (item.href) {
    return (
      <Link to={item.href} onClick={onNavigate} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <button
      type="button"
      onClick={() => {
        scrollToSection(item.id)
        onNavigate?.()
      }}
      className={className}
    >
      {children}
    </button>
  )
}

export function LandingNavLinks({
  onNavigate,
  className,
  variant = 'menu',
}: {
  onNavigate?: () => void
  className?: string
  variant?: Variant
}) {
  const { t } = useTranslation()

  if (variant === 'pills') {
    return (
      <nav className={cn('flex items-center gap-1', className)}>
        {ALL_NAV_ITEMS.map((item) => (
          <NavEntry
            key={item.id}
            item={item}
            onNavigate={onNavigate}
            className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {t(`landing.nav.${item.id}`)}
          </NavEntry>
        ))}
      </nav>
    )
  }

  return (
    <nav className={cn('flex flex-col gap-0.5', className)}>
      {ALL_NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <NavEntry
            key={item.id}
            item={item}
            onNavigate={onNavigate}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="h-4 w-4" />
            </span>
            {t(`landing.nav.${item.id}`)}
          </NavEntry>
        )
      })}
    </nav>
  )
}
