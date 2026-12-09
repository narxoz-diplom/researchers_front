import type { ComponentType } from 'react'
import {
  Activity,
  FlaskConical,
  Lightbulb,
  MessageCircle,
  Microscope,
  ShoppingBag,
  Wrench,
} from 'lucide-react'
import { BookMarkIcon } from '@/shared/components/BrandIcon'
import type { SectionId } from './types'

export interface LandingNavItem {
  id: SectionId
  icon: ComponentType<{ className?: string }>
  /** A page of its own: the item opens it instead of scrolling the landing. */
  href?: string
}

export const PRIORITY_NAV: LandingNavItem[] = [
  { id: 'courses', icon: ShoppingBag },
  { id: 'services', icon: Lightbulb, href: '/research-services' },
]

export const NAV_ITEMS: LandingNavItem[] = [
  { id: 'about', icon: Microscope },
  { id: 'publication', icon: BookMarkIcon },
  { id: 'methods', icon: FlaskConical },
  { id: 'tools', icon: Wrench },
  { id: 'wellness', icon: Activity },
]

export const CONTACT_NAV: LandingNavItem[] = [{ id: 'contact', icon: MessageCircle }]

export const ALL_NAV_ITEMS = [...PRIORITY_NAV, ...NAV_ITEMS, ...CONTACT_NAV]

export function scrollToSection(id: SectionId) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
