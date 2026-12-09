import type { ComponentType } from 'react'
import { Activity, FlaskConical, Lightbulb, Microscope, ShoppingBag, Wrench } from 'lucide-react'
import { BookMarkIcon } from '@/shared/components/BrandIcon'
import type { SectionId } from './types'

export interface LandingNavItem {
  id: SectionId
  icon: ComponentType<{ className?: string }>
  /** A page of its own: the item opens it instead of scrolling the landing. */
  href?: string
}

/** Landing sections, in the order they appear on the page. */
export const NAV_ITEMS: LandingNavItem[] = [
  { id: 'about', icon: Microscope },
  { id: 'publication', icon: BookMarkIcon },
  { id: 'methods', icon: FlaskConical },
  { id: 'tools', icon: Wrench },
  { id: 'wellness', icon: Activity },
]

const COURSES_NAV: LandingNavItem = { id: 'courses', icon: ShoppingBag }
const SERVICES_NAV: LandingNavItem = { id: 'services', icon: Lightbulb, href: '/research-services' }

/**
 * The main menu: «Біз туралы», «Курстар», the landing sections, and research services last.
 * The feedback section stays on the page but is not in the menu.
 */
export const ALL_NAV_ITEMS: LandingNavItem[] = [
  ...NAV_ITEMS.filter(({ id }) => id === 'about'),
  COURSES_NAV,
  ...NAV_ITEMS.filter(({ id }) => id !== 'about'),
  SERVICES_NAV,
]

export function scrollToSection(id: SectionId) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
