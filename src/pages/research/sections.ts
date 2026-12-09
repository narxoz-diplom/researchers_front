import type { ComponentType } from 'react'
import { AudioLines, Briefcase, Calculator, Microscope } from 'lucide-react'

/**
 * The parts of «Зерттеу қызметтері», each on a page of its own.
 * Texts under `research.sections.<id>`.
 */
export const RESEARCH_SECTIONS: {
  id: 'transcription' | 'proposals' | 'research' | 'sampleSize'
  path: string
  icon: ComponentType<{ className?: string }>
}[] = [
  { id: 'transcription', path: '/research-services/transcription', icon: AudioLines },
  { id: 'proposals', path: '/research-services/proposals', icon: Briefcase },
  { id: 'research', path: '/research-services/research', icon: Microscope },
  { id: 'sampleSize', path: '/research-services/sample-size', icon: Calculator },
]

export const RESEARCH_WORK_PATH = '/research-services/research'
