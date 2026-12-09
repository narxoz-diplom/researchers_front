export type SectionId =
  | 'courses'
  | 'services'
  | 'about'
  | 'publication'
  | 'methods'
  | 'tools'
  | 'wellness'
  | 'contact'

/** Sections with static Unsplash images on the landing page. */
export type ImageSectionId = Exclude<SectionId, 'courses' | 'services' | 'about' | 'contact'>
