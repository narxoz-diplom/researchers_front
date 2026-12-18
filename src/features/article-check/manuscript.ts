import type { Citation, ExtractedText, Manuscript, Reference, SectionId, TextLanguage } from './types'

/** Headings as authors write them in English, Russian and Kazakh, without numbers and punctuation. */
const HEADINGS: [SectionId, RegExp][] = [
  ['abstract', /^(structured )?(abstract|summary|аннотация|резюме|аңдатпа|түйіндеме|түйін)$/],
  [
    'keywords',
    /^(key ?words( and phrases)?|index terms|ключевые слова|кілт(тік)? сөздер|түйін(ді)? сөздер|негізгі сөздер)$/,
  ],
  [
    'references',
    /^(references?|reference list|bibliography|works cited|literature cited|(список )?(использованн(ой|ая|ых) )?(литератур[аы]|источников)( и источников)?|список использованн(ой|ых) (литературы|источников)|библиография|(пайдаланыл?ған )?әдебиет(тер)?( тізімі)?)$/,
  ],
  ['introduction', /^(introduction|background|введение|кіріспе)( and .{3,40}| и .{3,40}| және .{3,40})?$/],
  [
    'literature',
    /^(.{0,30}literature review|review of (the |related )?literature|literature( background)?|related works?|theoretical (framework|background|foundations?)|conceptual framework|обзор литературы|.{0,20}теоретическ(ие|ая|ий) .{3,30}|әдебиет(тер)?(ге|ке|терге)? шолу|теориялық .{3,30})/,
  ],
  [
    'methods',
    /^((research |study )?(methods?|methodology)|materials? (and|&) methods?|methods? (and|&) .{3,30}|methodology (and|&) .{3,30}|data (and|&) method.*|research design( .{0,30})?|experimental|(материалы и )?метод(ы|ология|ика)( .{0,40})?|(зерттеу )?(материалдар[ыі]? (мен|және) )?әдіс(тер|тері|темесі|намасы)?( .{0,40})?|зерттеу әдіс.{0,40})$/,
  ],
  [
    'results',
    /^((research |empirical |main )?(results?|findings)( (and|&) .{3,30})?|(data )?analysis (and|&) (results|findings)|(анализ и )?результаты( .{0,40})?|(талдау (мен|және) )?(зерттеу )?нәтиже(лер|лері)?( .{0,40})?)$/,
  ],
  ['discussion', /^((general )?discussions?( (and|&|of) .{3,40})?|обсуждение( .{0,40})?|талқылау( .{0,40})?)$/],
  [
    'conclusion',
    /^(conclusions?( (and|&) .{3,40})?|concluding remarks|summary and conclusions?|заключение|выводы?( .{0,30})?|қорытынды(лар)?( .{0,30})?)$/,
  ],
  [
    'other',
    /^(acknowledge?ments?|funding( .{0,30})?|financial support|(declaration of )?(conflicts?|competing|declaration).{0,50}|data availability.{0,30}|(author|credit).{0,40}contributions?.{0,20}|ethic(s|al).{0,50}|appendi(x|ces).{0,40}|supplementary.{0,40}|about the authors?|information about.{0,30}|благодарност.{0,40}|финансирование.{0,30}|конфликт интересов|приложени.{0,30}|сведения об автор.{0,20}|алғыс.{0,30}|қаржыландыру.{0,30}|мүдделер қақтығысы|қосымша.{0,30}|авторлар туралы.{0,30})$/,
  ],
]

/** What an article has before its first chapter. */
const FRONT: SectionId[] = ['abstract', 'keywords']

function headingOf(line: string): SectionId | undefined {
  const heading = line
    .trim()
    .replace(/^(\d+(\.\d+)*\.?|[IVX]+\.)\s+/, '')
    // «Список литературы / References», «Список литературы (References)»
    .replace(/\s*[/(].*$/, '')
    .replace(/[\s.:—–-]+$/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
  if (heading.length < 4 || heading.length > 80) return undefined
  return HEADINGS.find(([, pattern]) => pattern.test(heading))?.[0]
}

/** «Keywords: a, b» or «Introduction. The study…»: a heading and the text after it on one line. */
function runInHeading(line: string): { id: SectionId; rest: string } | undefined {
  const match = /^((?:\d+(?:\.\d+)*\.?\s+)?[^.:—–]{4,50}?)\s*(?:[.:—–]|\s-\s)\s*(\S.*)$/u.exec(line.trim())
  const id = match ? headingOf(match[1]) : undefined
  if (match && id) return { id, rest: match[2] }
  // Journals also print «Abstract This paper…» with no mark in between.
  const plain = /^(abstract|аннотация|аңдатпа|keywords|key words|ключевые слова|кілт сөздер)\s+(\S.{20,})$/iu.exec(
    line.trim(),
  )
  const plainId = plain ? headingOf(plain[1]) : undefined
  return plain && plainId ? { id: plainId, rest: plain[2] } : undefined
}

interface RawSection {
  id: SectionId
  lines: string[]
}

function splitSections(lines: string[]): RawSection[] {
  // «Methods:» inside a structured abstract is not the chapter, so chapters count from the introduction.
  const hasIntroduction = lines.some((line) => headingOf(line) === 'introduction')
  const sections: RawSection[] = [{ id: 'front', lines: [] }]
  let inChapters = !hasIntroduction

  for (const line of lines) {
    const current = sections[sections.length - 1]
    const own = headingOf(line)
    const runIn = own ? undefined : runInHeading(line)
    const id = own ?? runIn?.id

    let opens = id !== undefined
    if (id && !FRONT.includes(id) && id !== 'references') {
      if (id === 'introduction') {
        opens = !inChapters || !hasIntroduction
        if (runIn && (current.id === 'abstract' || hasIntroduction)) opens = false
        if (own && /background/i.test(line) && current.id === 'abstract') opens = false
        if (opens) inChapters = true
      } else if (!inChapters || current.id === 'abstract') {
        opens = false
      }
    }
    // Once the chapters began, «Summary» or «Keywords» at the start of a sentence means nothing.
    if (id && FRONT.includes(id) && runIn && sections.some((section) => section.id === 'introduction')) opens = false
    if (id === 'references' && runIn) opens = false
    // «Методика обучения: …» in the reference list is a book, and a chapter does not begin twice mid-line.
    if (current.id === 'references' && (runIn || id !== 'other')) opens = false
    if (runIn && sections.some((section) => section.id === id) && !FRONT.includes(runIn.id)) opens = false

    if (opens && id) {
      sections.push({ id, lines: runIn ? [runIn.rest] : [] })
      // «Results and discussion» is both chapters at once.
      if (id === 'results' && /discussion|обсуждени|талқылау/i.test(line.slice(0, 80))) {
        sections.push({ id: 'discussion', lines: [] })
      }
      if (id === 'discussion' && /conclusion|заключени|вывод|қорытынды/i.test(line.slice(0, 80))) {
        sections.push({ id: 'conclusion', lines: [] })
      }
      continue
    }
    // Keywords take a line or two; what follows without a heading is the article.
    const last = current.lines[current.lines.length - 1]
    if (current.id === 'keywords' && last !== undefined && !/[,;]$/.test(last)) {
      sections.push({ id: 'front', lines: [line] })
      continue
    }
    current.lines.push(line)
  }
  return sections
}

export function parseManuscript({ text, title, hasReviewMarks }: ExtractedText): Manuscript {
  const lines = text
    .normalize('NFC')
    .replace(/\u00ad/g, '')
    .replace(/\u00a0/g, ' ')
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
  const raw = splitSections(lines)

  const referencesAt = raw.findIndex((section) => section.id === 'references')
  const references = referencesAt >= 0 ? parseReferences(raw[referencesAt].lines) : []

  const firstChapter = raw.findIndex((section) => section.id === 'introduction')
  const keywordsAt = raw.findIndex((section) => section.id === 'keywords')
  const bodyFrom = firstChapter >= 0 ? firstChapter : keywordsAt + 1
  const bodySections = raw.slice(bodyFrom, referencesAt >= 0 ? referencesAt : undefined)
  const body = bodySections
    .filter((section) => section.id !== 'abstract' && section.id !== 'keywords')
    .map((section) => joinLines(section.lines))
    .join('\n')
  const language = detectLanguage(body)

  const sections: Manuscript['sections'] = {}
  for (const section of raw) {
    if (section.id === 'abstract' || section.id === 'references') continue
    const joined = joinLines(section.lines)
    sections[section.id] = sections[section.id] ? `${sections[section.id]}\n${joined}` : joined
  }
  // «Results and discussion» was split into an empty chapter and a full one.
  if (sections.results === '' && sections.discussion) sections.results = sections.discussion
  if (sections.discussion === '' && sections.conclusion) sections.discussion = sections.conclusion

  // Kazakhstani journals ask for the abstract in three languages: take the one in the article's own.
  const abstracts = raw.filter((section) => section.id === 'abstract').map((section) => joinLines(section.lines))
  const abstract = abstracts.find((item) => item && detectLanguage(item) === language) ?? abstracts.find(Boolean)
  if (abstract) sections.abstract = abstract
  const keywordLists = raw.filter((section) => section.id === 'keywords').map((section) => joinLines(section.lines))
  const keywordLine = keywordLists.find((item) => item && detectLanguage(item) === language) ?? keywordLists[0] ?? ''

  const numericCitations = findNumericCitations(body)
  const authorCitations = findAuthorCitations(body)
  const citationStyle =
    numericCitations.size >= 3 && numericCitations.size >= authorCitations.length / 2
      ? 'numeric'
      : authorCitations.length > 0
        ? 'author-year'
        : numericCitations.size > 0
          ? 'numeric'
          : 'none'

  return {
    title: title ?? guessTitle(lines),
    language,
    sections,
    body,
    wordCount: countWords(body),
    keywords: keywordLine
      .split(keywordLine.includes(';') ? ';' : /[,·•]/)
      .map((keyword) => keyword.trim().replace(/\.$/, ''))
      .filter(Boolean),
    references,
    citationStyle,
    numericCitations,
    authorCitations,
    fullText: lines.join('\n'),
    hasReviewMarks: hasReviewMarks ?? false,
    hasEnglishAbstract: lines.some((line) => /^(abstract|summary)\b/i.test(line)),
  }
}

/** Joins printed lines into running text, closing words hyphenated at a line end. */
function joinLines(lines: string[]): string {
  return lines.reduce((text, line) => {
    if (!text) return line
    if (/\p{Ll}-$/u.test(text) && /^\p{Ll}/u.test(line)) return text.slice(0, -1) + line
    // A printed line breaks mid-sentence; a paragraph ends with a full stop.
    return `${text}${/[.!?:;)\]»”"]$/.test(text) ? '\n' : ' '}${line}`
  }, '')
}

/** Lower case without accents: «Låftman» in the list and «Laftman» in the text are one person. */
export function plain(text: string): string {
  // Cyrillic «й» and «ё» are letters of their own, so only Latin loses its marks.
  return text
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .toLowerCase()
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length
}

export function detectLanguage(text: string): TextLanguage {
  const sample = text.slice(0, 20_000)
  const latin = sample.match(/[a-z]/gi)?.length ?? 0
  const cyrillic = sample.match(/[а-яё]/gi)?.length ?? 0
  if (latin >= cyrillic) return 'en'
  const kazakh = sample.match(/[әғқңөұүһі]/gi)?.length ?? 0
  return kazakh / (cyrillic + kazakh) > 0.03 ? 'kk' : 'ru'
}

function guessTitle(lines: string[]): string | undefined {
  return lines
    .slice(0, 12)
    .find(
      (line) =>
        countWords(line) >= 4 &&
        !headingOf(line) &&
        !runInHeading(line) &&
        !/@|https?:|doi|удк|әож|мрнти|ғтамр|irsti|udc|issn|university|университет|department|кафедра/i.test(line),
    )
}

const NUMBERED_REFERENCE = /^\[?(\d{1,3})(\]|\.|\)|\s(?=\p{Lu}))\s*/u
const YEAR = /(?:19|20)\d{2}/

export function parseReferences(lines: string[]): Reference[] {
  const numbered = lines.filter((line) => NUMBERED_REFERENCE.test(line)).length
  const withYear = lines.filter((line) => YEAR.test(line)).length
  const entries: string[] = []

  const startsNew = (line: string): boolean => {
    const previous = entries[entries.length - 1]
    if (previous === undefined) return true
    if (numbered >= 3 && numbered >= lines.length * 0.15) {
      const match = NUMBERED_REFERENCE.exec(line)
      const before = NUMBERED_REFERENCE.exec(previous)
      return match !== null && (before === null || Number(match[1]) === Number(before[1]) + 1)
    }
    if (!YEAR.test(previous)) return false
    // Most lines hold a whole entry: one paragraph each.
    if (withYear >= lines.length * 0.7) return YEAR.test(line) || /^\p{Lu}/u.test(line)
    // Printed lines: an entry starts with «Surname, N.» after a finished one.
    return /^\p{Lu}[\p{L}'’\- ]{1,40},?\s+(\p{Lu}\.|\p{Lu}\p{Ll}+,)/u.test(line) && /[.\d/)\]a-z]$/i.test(previous)
  }

  for (const line of lines) {
    if (startsNew(line)) entries.push(line)
    else entries[entries.length - 1] = joinReference(entries[entries.length - 1], line)
  }
  return entries
    .map((entry) => entry.replace(NUMBERED_REFERENCE, '').trim())
    .filter((entry) => countWords(entry) >= 4)
    .map(toReference)
}

function joinReference(entry: string, line: string): string {
  // A DOI or a link is often broken in two by the end of a printed line.
  if (/(https?:\/\/|10\.\d{4,9}\/)\S*[-/._\w]$/.test(entry) && /^[\w./-]+$/.test(line.split(' ')[0])) {
    return entry + line
  }
  return /\p{Ll}-$/u.test(entry) && /^\p{Ll}/u.test(line) ? entry.slice(0, -1) + line : `${entry} ${line}`
}

function toReference(raw: string): Reference {
  const doi = findDoi(raw)
  const withoutLinks = raw.replace(/https?:\/\/\S+/g, ' ').replace(/10\.\d{4,9}\/\S+/g, ' ')
  const limit = new Date().getFullYear() + 1
  const inBrackets = /\(((?:19|20)\d{2})[a-z]?(?:,[^)]*)?\)/.exec(withoutLinks)?.[1]
  const years = (withoutLinks.match(/(?<!\d)(?:19|20)\d{2}(?!\d)/g) ?? []).map(Number).filter((year) => year <= limit)
  const author = /^\p{Lu}[\p{L}'’-]+/u.exec(raw)?.[0]
  return { raw, doi, author, year: inBrackets ? Number(inBrackets) : years[years.length - 1] }
}

export function findDoi(text: string): string | undefined {
  let doi = /10\.\d{4,9}\/[^\s"<>]+/.exec(text)?.[0]
  if (!doi) return undefined
  // Sentence punctuation is not part of the DOI, but «(97)» inside it is.
  for (;;) {
    const opened = doi.split('(').length
    const closed = doi.split(')').length
    if (/[.,;:\]]$/.test(doi) || (doi.endsWith(')') && closed > opened)) doi = doi.slice(0, -1)
    else return doi
  }
}

/** Page numbers in a citation: «[6, 22-б.]», «[7, с. 15]», «[8, pp. 3–5]». */
const CITED_PAGES =
  /,\s*(?:pp?|[сc]|стр|бб?)\.?\s*\d+(?:\s*[-–]\s*\d+)?|,\s*\d+(?:\s*[-–]\s*\d+)?\s*[-–]?\s*(?:бб?|беттер|[сc]|p)(?![\p{L}])\.?/giu

/** Numbers inside every «[1, 3–5]», without the pages. */
export function citationMarks(text: string): string[] {
  return (
    [...text.matchAll(/\[(\d{1,3}[^[\]]{0,60})\]/g)]
      .map(([, inside]) => inside.replace(CITED_PAGES, '').trim())
      // «[1, 78-қор, 2-іс]»: an archive file after the number, so only the number counts.
      .map((inside) =>
        /^\d{1,3}(?:\s*[-–,;]\s*\d{1,3})*$/.test(inside) ? inside : (/^\d{1,3}(?=\s*[,;:])/.exec(inside)?.[0] ?? ''),
      )
      .filter(Boolean)
  )
}

export function findNumericCitations(text: string): Set<number> {
  const numbers = new Set<number>()
  for (const list of citationMarks(text)) {
    for (const part of list.split(/[,;]/)) {
      const [from, to = from] = part.split(/[-–]/).map((value) => Number(value.trim()))
      if (to - from > 60) continue
      for (let number = from; number <= to; number += 1) numbers.add(number)
    }
  }
  return numbers
}

const SURNAME = "\\p{Lu}[\\p{L}'’-]+"

export function findAuthorCitations(text: string): Citation[] {
  const found = new Map<string, Citation>()
  const add = (author: string, year: string) => {
    const limit = new Date().getFullYear() + 1
    if (Number(year) > limit) return
    found.set(`${author.toLowerCase()}-${year}`, { author, year: Number(year) })
  }
  // «(Smith et al., 2020; Jones & Lee, 2019, 2021)», in Russian journals also «[Иванов, 2020]»
  for (const [, group] of text.matchAll(/[([]([^()[\]]{3,400}?(?:19|20)\d{2}[a-z]?[^()[\]]{0,200})[)\]]/g)) {
    for (const part of group.split(';')) {
      const author = new RegExp(
        `^\\s*(?:(?:see|e\\.g\\.,?|cf\\.|see also|см\\.|қараңыз)\\s+)*(${SURNAME})(.*)$`,
        'u',
      ).exec(part)
      if (!author) continue
      const year = /(?:^|[\s,])((?:19|20)\d{2})[a-z]?/.exec(author[2])
      // «(Almaty, 2020)» and «(May 2020)» have the same shape; a month is easy to tell.
      if (year && !MONTHS.test(author[1])) add(author[1], year[1])
    }
  }
  // «Smith et al. (2020)», «Smith and Jones (2020)»
  const narrative = new RegExp(
    `(${SURNAME})(?:\\s+et al\\.?|\\s+және басқалар|\\s+и др\\.?|(?:,\\s*${SURNAME})*,?\\s+(?:and|&|және|мен|и)\\s+${SURNAME})?\\s+\\(((?:19|20)\\d{2})[a-z]?[),;]`,
    'gu',
  )
  for (const [, author, year] of text.matchAll(narrative)) if (!MONTHS.test(author)) add(author, year)
  return [...found.values()]
}

const MONTHS =
  /^(january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|winter|in|since|from|until|the|table|figure|issues?|vol|volume|stage|phase|wave)$/i
