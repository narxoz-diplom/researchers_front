import type { ComponentType } from 'react'
import { AudioLines, BookOpenCheck, Briefcase, Calculator, FileSearch, Microscope } from 'lucide-react'

/**
 * The parts of «Зерттеу қызметтері», each on a page of its own.
 * Texts under `research.sections.<id>`.
 */
export const RESEARCH_SECTIONS: {
  id: 'transcription' | 'proposals' | 'research' | 'sampleSize' | 'articleCheck' | 'journalFinder'
  path: string
  icon: ComponentType<{ className?: string }>
}[] = [
  { id: 'transcription', path: '/research-services/transcription', icon: AudioLines },
  { id: 'proposals', path: '/research-services/proposals', icon: Briefcase },
  { id: 'research', path: '/research-services/research', icon: Microscope },
  { id: 'sampleSize', path: '/research-services/sample-size', icon: Calculator },
  { id: 'articleCheck', path: '/research-services/article-check', icon: FileSearch },
  { id: 'journalFinder', path: '/research-services/journal-finder', icon: BookOpenCheck },
]

export const RESEARCH_WORK_PATH = '/research-services/research'
