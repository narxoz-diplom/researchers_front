import type { ComponentType } from 'react'
import { AudioLines, Briefcase, Microscope } from 'lucide-react'

/**
 * The three parts of «Зерттеу қызметтері», each on a page of its own.
 * Texts under `research.sections.<id>`.
 */
export const RESEARCH_SECTIONS: {
  id: 'transcription' | 'proposals' | 'research'
  path: string
  icon: ComponentType<{ className?: string }>
}[] = [
  { id: 'transcription', path: '/research-services/transcription', icon: AudioLines },
  { id: 'proposals', path: '/research-services/proposals', icon: Briefcase },
  { id: 'research', path: '/research-services/research', icon: Microscope },
]

export const RESEARCH_WORK_PATH = '/research-services/research'
