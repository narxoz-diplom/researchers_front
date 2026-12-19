import type { ComponentType } from 'react'
import {
  AudioLines,
  BookMarked,
  BookOpenCheck,
  Briefcase,
  Calculator,
  FileSearch,
  FlaskConical,
  Microscope,
} from 'lucide-react'

/**
 * The parts of «Зерттеу қызметтері», each on a page of its own.
 * Texts under `research.sections.<id>`.
 */
export const RESEARCH_SECTIONS: {
  id:
    | 'transcription'
    | 'proposals'
    | 'research'
    | 'sampleSize'
    | 'articleCheck'
    | 'journalFinder'
    | 'kzJournals'
    | 'dataLab'
  path: string
  icon: ComponentType<{ className?: string }>
}[] = [
  { id: 'transcription', path: '/research-services/transcription', icon: AudioLines },
  { id: 'proposals', path: '/research-services/proposals', icon: Briefcase },
  { id: 'research', path: '/research-services/research', icon: Microscope },
  { id: 'sampleSize', path: '/research-services/sample-size', icon: Calculator },
  { id: 'articleCheck', path: '/research-services/article-check', icon: FileSearch },
  { id: 'journalFinder', path: '/research-services/journal-finder', icon: BookOpenCheck },
  { id: 'kzJournals', path: '/research-services/kz-journals', icon: BookMarked },
  { id: 'dataLab', path: '/research-services/data-lab', icon: FlaskConical },
]

export const RESEARCH_WORK_PATH = '/research-services/research'
