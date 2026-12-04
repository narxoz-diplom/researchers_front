import type { TFunction } from 'i18next'

/** Stable codes aligned with landing section ids. */
export const COURSE_SECTION_CATEGORIES = [
  'publication',
  'methods',
  'tools',
  'wellness',
] as const

export type CourseSectionCategory = (typeof COURSE_SECTION_CATEGORIES)[number]

export function isCourseSectionCategory(
  value: string | null | undefined,
): value is CourseSectionCategory {
  return (
    typeof value === 'string' &&
    (COURSE_SECTION_CATEGORIES as readonly string[]).includes(value)
  )
}

export function getCategoryLabel(
  category: string | null | undefined,
  t: TFunction,
): string {
  if (isCourseSectionCategory(category)) {
    return t(`landing.nav.${category}`)
  }
  return category?.trim() || t('landing.marketplace.defaultCategory')
}

/** Section codes of a course; falls back to the deprecated single `category`. */
export function getCourseCategories(course: {
  category?: string | null
  categories?: string[] | null
}): string[] {
  if (course.categories?.length) return course.categories
  return course.category?.trim() ? [course.category] : []
}

/** Translated labels of every section the course belongs to (at least one). */
export function getCategoryLabels(
  course: { category?: string | null; categories?: string[] | null },
  t: TFunction,
): string[] {
  const codes = getCourseCategories(course)
  if (!codes.length) return [t('landing.marketplace.defaultCategory')]
  return codes.map((code) => getCategoryLabel(code, t))
}
