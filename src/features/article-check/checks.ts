import { citationMarks, countWords, plain } from './manuscript'
import type {
  ArticleType,
  CheckGroup,
  CheckResult,
  CheckStatus,
  JournalLimits,
  Manuscript,
  Reference,
  SectionId,
} from './types'

/** What most Scopus journals ask for; the target journal's own rules come first. */
export const TYPICAL = {
  words: [5000, 10000],
  abstractWords: [150, 250],
  titleWords: [5, 20],
  keywords: [4, 8],
  references: 30,
  reviewReferences: 50,
  recentYears: 5,
  recentShare: 40,
  sentenceWords: 28,
} as const

const DETAILS_LIMIT = 12

/** Signs of a topic in the text, in the three languages manuscripts come in. */
const SIGNS = {
  gap: /research gap|\bgap in|\bgaps?\b.{0,40}(literature|knowledge|research)|under-?(explored|studied|researched)|little (is known|attention|research)|few studies|no (published|previous|prior|existing|empirical) |to the best of our knowledge|limited (research|evidence|studies)|lack of (research|studies|evidence)|(has|have) not (yet )?been|remains? (unclear|unexplored|understudied)|scarce|недостаточно (изучен|исследован)|мало ?изучен|не (изучен|исследован)|пробел|остаётся (неясн|открыт)|жеткілікті (зерттелме|деңгейде зерттелме)|аз зерттелген|зерттелмеген|олқылық|ғылыми алшақтық/i,
  aim: /\b(aims?|purpose|objectives?|goal) of (this|the|our)|(this|the|our|present) (study|paper|article|research) (aims?|seeks|examines|investigates|explores|analy[sz]es)|(this|the present) (study|paper|article|work|research),? we |\bwe (aim|examine|investigate|explore|propose|test|study)\b|\bthe (aim|purpose|objective|goal) (was|is) |research questions?|\bRQ ?\d|hypothes[ie]s|\bH1\b|цель(ю)? (данно|настояще|исследован|стать|работ)|исследовательск(ий|ие) вопрос|гипотез|мақсат(ы|ымыз|ында)|зерттеу сұрағ|зерттеу сұрақтар|болжам/i,
  sample:
    /\b(participants?|respondents?|informants?|interviewees|sample (of|size|consist|includ|compris)|sampling|observations|dataset|patients)\b|\bn ?= ?\d|выборк|респондент|участник|информант|іріктеу|іріктеме|қатысушы/i,
  validity:
    /cronbach|composite reliability|\bCFA\b|\bAVE\b|reliability|validity|validated|pilot (study|test|survey)|pre-?test|robustness|кронбах|надёжност|надежност|валидност|валидизац|апробац|пилотн|сенімділі|валидтілі|жарамдылы|пилоттық|сынақ зерттеу/i,
  trust:
    /triangulat|member[- ]check|saturation|reflexiv|inter-?coder|inter-?rater|trustworth|credibility|audit trail|thematic analysis|\bcod(ed|ing|ebook)\b|триангуляц|насыщени|рефлексивн|кодирован|кодировк|қанығ|қанықты|рефлексив|кодтау|кодталды/i,
  pValue:
    /\bp ?[<=>≤] ?0?[.,]\d|p-value|statistically significant|статистически значим|статистикалық маңызды|уровень значимости|маңыздылық деңгейі/i,
  effect:
    /effect size|cohen'?s d|η ?²|eta squared|partial eta|confidence interval|\b9[059] ?% ?CI\b|\bCI ?[[(=:]|\bR ?²|R-squared|β ?=|odds ratio|\bOR ?=|стандартизованн|доверительн|размер эффекта|сенімділік интервал|әсер мөлшері|әсер көлемі/i,
  search:
    /prisma|inclusion (and exclusion )?criteria|search (strategy|string|terms?)|(scopus|web of science|pubmed|eric|google scholar).{0,80}(search|database|retriev|quer)|(search|database|retriev|quer).{0,80}(scopus|web of science|pubmed)|критери(и|ев) (включения|отбора|исключения)|поиск(овый|а)? (запрос|стратеги|литератур)|іріктеу критерий|енгізу критерий|іздеу (стратегия|сұран)/i,
  limitations:
    /limitations?\b|ограничени(я|й|е) (исследован|данно|настоящ|работ)|имеет (ряд )?ограничени|шектеу(лер|лері|лерге|і) |шектеулер/i,
  contribution:
    /contribut(es?|ion|ions|ing) to|(theoretical|practical|policy|managerial) (contributions?|implications?|significance)|implications? for|(теоретическ|практическ|научн)[а-яё]* (значимост|вклад|ценност|новизн)|вносит вклад|вклад в|(теориялық|практикалық|ғылыми) (маңыз|үлес|жаңалы|құнды)|үлес қос/i,
  ethics:
    /ethic(s|al) (approval|committee|review|clearance|board|consent|consideration|statement)|institutional review board|\bIRB\b|informed consent|declaration of helsinki|consent (was|to participate)|этическ(ий|ого|ая|ие|их) (комитет|комисси|одобрен|экспертиз|норм|принцип)|информированн(ое|ого) согласи|этика(лық)? (комитет|комиссия|мақұлда|норма|қағида|рұқсат)|ақпараттандырылған келісім|хабардар келісім/i,
  funding:
    /funding|funded by|financial support|supported by (the |a )?(grant|ministry|science|research|university)|grant (no|number)|финансирован|грант|қаржыландыр/i,
  conflict:
    /conflicts? of interests?|competing interests?|declaration of interests?|конфликт(а|ов|ы)? интересов|мүдделер қақтығыс|мүдде қақтығыс/i,
  data: /data availability|availability of data|data (are|is|that support).{0,60}available|available (from|on|upon) .{0,30}request|доступност[ьи] данных|данные доступны|деректер(дің)? (қолжетімді|ашықты)|деректерге қолжетім/i,
  ai: /(generative ai|artificial intelligence|\bAI\b).{0,80}(tools?|assist|declar|disclos|statement|writing process)|chatgpt|large language model|no generative ai|(использован|применен)[а-яё]* .{0,40}(ИИ|искусственн|нейросет)|(жасанды интеллект|ЖИ ).{0,60}(қолдан|пайдалан)/i,
} satisfies Record<string, RegExp>

/** Words of a chatbot's reply left in the article: editors reject for these on sight. */
const CHATBOT = [
  /as an ai (language )?model/i,
  /as of my (last )?(knowledge|training) (update|cutoff)/i,
  /regenerate response/i,
  /^(certainly|sure|of course)[!,] (here|i)/im,
  /here is (a|the|your) (revised|rewritten|improved|polished) (version|text|paragraph)/i,
  /i hope this (helps|email)/i,
  /как (языковая модель|искусственный интеллект),? я/i,
  /вот (исправленн|переписанн|улучшенн)[а-яё]+ (верси|текст|вариант)/i,
  /тілдік модель ретінде/i,
  /міне,? (түзетілген|жақсартылған) (нұсқа|мәтін)/i,
  /contentReference|oaicite|turn\d+search\d+|utm_source=chatgpt/i,
]

/** Draft leftovers: broken Word links and notes to self. */
const LEFTOVERS =
  /error! (reference source|bookmark) not (found|defined)|ошибка! (источник ссылки не найден|закладка не определена)|\[(citation|source|reference|ref) (needed|missing)\]|lorem ipsum|\bTODO\b|\bTBD\b|\bX{3,}\b|\?{3,}|\[(insert|вставить|қосу)[^\]]*\]/gi

const AI_CLICHES =
  /\b(delv(e|es|ing) into|rich tapestry|intricate (interplay|tapestry)|ever-evolving|in today's (rapidly|fast|digital)|it is (important|worth) (to note|noting)|plays? a (crucial|pivotal|vital) role|multifaceted|underscor(e|es|ing) the (importance|need|significance)|paving the way|navigat(e|ing) the complexities|testament to|game-?changer|unlock(ing)? the potential)\b/gi

type Extra = Pick<CheckResult, 'values' | 'details'>

export function runChecks(article: Manuscript, type: ArticleType, limits: JournalLimits = {}): CheckResult[] {
  return [
    ...checkStructure(article, type, limits),
    ...checkContent(article, type),
    ...checkReferences(article, type === 'review'),
    ...checkStatements(article, type),
    ...checkStyle(article),
  ].map((result) => ({ ...result, details: result.details?.length ? result.details : undefined }))
}

function collector(group: CheckGroup) {
  const results: CheckResult[] = []
  const add = (id: string, status: CheckStatus, note: string, extra: Extra = {}) => {
    results.push({ id, group, status, note, ...extra })
  }
  return { results, add }
}

function checkStructure(article: Manuscript, type: ArticleType, limits: JournalLimits): CheckResult[] {
  const { results, add } = collector('structure')
  const { sections } = article

  if (article.title) {
    const count = countWords(article.title)
    const [min, max] = TYPICAL.titleWords
    const note = count > max ? 'long' : count < min ? 'short' : 'ok'
    add('title', note === 'ok' ? 'pass' : 'warn', note, {
      values: { count, min, max },
      details: note === 'ok' ? undefined : [shorten(article.title, 300)],
    })
  }

  if (!sections.abstract) add('abstract', 'fail', 'missing')
  else {
    const count = countWords(sections.abstract)
    const max = limits.maxAbstractWords ?? TYPICAL.abstractWords[1]
    const min = Math.min(TYPICAL.abstractWords[0], Math.round(max * 0.6))
    const note = count > max ? 'long' : count < min ? 'short' : 'ok'
    const far = count > max * 1.5 || count < min / 2
    add('abstract', note === 'ok' ? 'pass' : far ? 'fail' : 'warn', note, { values: { count, min, max } })
  }

  const count = article.keywords.length
  const [min, max] = TYPICAL.keywords
  const note = count === 0 ? 'missing' : count < min ? 'few' : count > max ? 'many' : 'ok'
  add('keywords', note === 'ok' ? 'pass' : count === 0 ? 'fail' : 'warn', note, { values: { count, min, max } })

  const chapters: [SectionId, CheckStatus][] =
    type === 'review'
      ? [
          ['introduction', 'fail'],
          ['methods', 'warn'],
          ['conclusion', 'fail'],
        ]
      : [
          ['introduction', 'fail'],
          ['literature', 'warn'],
          ['methods', 'fail'],
          ['results', 'fail'],
          ['discussion', 'fail'],
          ['conclusion', 'warn'],
        ]
  for (const [id, missing] of chapters) {
    const found = Boolean(sections[id]?.trim())
    add(id, found ? 'pass' : missing, found ? 'ok' : 'missing')
  }

  const words = article.wordCount
  const maxWords = limits.maxWords ?? TYPICAL.words[1]
  const minWords = Math.min(TYPICAL.words[0], Math.round(maxWords * 0.5))
  const volume = words > maxWords ? 'long' : words < minWords ? 'short' : 'ok'
  const serious = volume === 'long' ? limits.maxWords !== undefined : words < minWords * 0.6
  add('volume', volume === 'ok' ? 'pass' : serious ? 'fail' : 'warn', volume, {
    values: { count: words, min: minWords, max: maxWords },
  })
  return results
}

/** Signs of what a reviewer looks for first. A sign missing is a reason to look, not a proof. */
function checkContent(article: Manuscript, type: ArticleType): CheckResult[] {
  const { results, add } = collector('content')
  const { sections, body } = article
  const sign = (id: string, found: boolean, missing: CheckStatus) =>
    add(id, found ? 'pass' : missing, found ? 'ok' : 'missing')

  const opening = [sections.abstract, sections.introduction, sections.literature].filter(Boolean).join('\n') || body
  sign('gap', SIGNS.gap.test(opening), 'fail')
  sign('aim', SIGNS.aim.test(opening), 'fail')

  if (type === 'review') sign('search', SIGNS.search.test(body), 'warn')
  else {
    const methods = sections.methods || body
    sign('sample', SIGNS.sample.test(methods) && /\d/.test(methods), 'fail')
  }
  if (type === 'quantitative' || type === 'mixed') {
    sign('validity', SIGNS.validity.test(body), 'warn')
    const p = SIGNS.pValue.test(body)
    const effect = SIGNS.effect.test(body)
    const note = p && effect ? 'ok' : p ? 'noEffect' : effect ? 'noP' : 'missing'
    add('statistics', note === 'ok' ? 'pass' : 'warn', note)
  }
  if (type === 'qualitative' || type === 'mixed') sign('trust', SIGNS.trust.test(body), 'fail')

  if (sections.discussion?.trim()) {
    const count = countCitations(sections.discussion, article)
    const note = count >= 3 ? 'ok' : count > 0 ? 'few' : 'missing'
    add('comparison', note === 'ok' ? 'pass' : note === 'few' ? 'warn' : 'fail', note, { values: { count } })
  }
  sign('limitations', SIGNS.limitations.test(body), 'warn')
  sign('contribution', SIGNS.contribution.test(`${sections.abstract ?? ''}\n${body}`), 'warn')
  return results
}

function checkReferences(article: Manuscript, isReview: boolean): CheckResult[] {
  const { results, add } = collector('references')
  const { references } = article
  const total = references.length
  if (total === 0) {
    add('referenceCount', 'fail', 'missing')
    return results
  }

  const needed = isReview ? TYPICAL.reviewReferences : TYPICAL.references
  add(
    'referenceCount',
    total >= needed ? 'pass' : total < needed / 2 ? 'fail' : 'warn',
    total >= needed ? 'ok' : 'few',
    {
      values: { count: total, min: needed },
    },
  )

  const years = references.flatMap(({ year }) => (year === undefined ? [] : [year]))
  if (years.length >= 5) {
    const since = new Date().getFullYear() - TYPICAL.recentYears
    const share = Math.round((years.filter((year) => year >= since).length / years.length) * 100)
    const recent = share >= TYPICAL.recentShare
    add('recency', recent ? 'pass' : share < TYPICAL.recentShare / 2 ? 'fail' : 'warn', recent ? 'ok' : 'old', {
      values: { share, since, min: TYPICAL.recentShare },
    })
  }

  const withDoi = references.filter(({ doi }) => doi).length
  const enough = withDoi / total >= 0.6
  add('doi', enough ? 'pass' : 'warn', enough ? 'ok' : 'few', { values: { count: withDoi, total } })

  if (article.citationStyle === 'none') add('citations', 'fail', 'missing')
  else {
    const { uncited, unlisted } = matchCitations(article)
    const list = (id: string, items: string[], found: CheckStatus) =>
      add(id, items.length ? found : 'pass', items.length ? 'found' : 'ok', {
        values: { count: items.length },
        details: limitDetails(items),
      })
    // Half the list uncited means footnotes or a style this page does not read, not half a list of mistakes.
    if (uncited.length > total / 2) add('uncited', 'warn', 'unclear')
    else list('uncited', uncited, 'warn')
    list('unlisted', unlisted, 'fail')
  }

  const duplicates = findDuplicates(references)
  add('duplicates', duplicates.length ? 'warn' : 'pass', duplicates.length ? 'found' : 'ok', {
    details: limitDetails(duplicates),
  })
  return results
}

/** What journals ask to state at the end of the article. */
function checkStatements({ fullText }: Manuscript, type: ArticleType): CheckResult[] {
  const { results, add } = collector('statements')
  const statement = (id: keyof typeof SIGNS, missing: CheckStatus = 'warn') => {
    const found = SIGNS[id].test(fullText)
    add(id, found ? 'pass' : missing, found ? 'ok' : 'missing')
  }
  if (type !== 'review') statement('ethics', type === 'quantitative' ? 'warn' : 'fail')
  statement('conflict')
  statement('funding')
  statement('data')
  statement('ai')
  return results
}

function checkStyle(article: Manuscript): CheckResult[] {
  const { results, add } = collector('style')
  const { fullText, body } = article
  const isEnglish = article.language === 'en'
  add('language', 'pass', article.language)
  if (!isEnglish) {
    add('englishAbstract', article.hasEnglishAbstract ? 'pass' : 'fail', article.hasEnglishAbstract ? 'ok' : 'missing')
  }

  const chatbot = unique(CHATBOT.flatMap((pattern) => around(fullText, pattern)))
  add('chatbot', chatbot.length ? 'fail' : 'pass', chatbot.length ? 'found' : 'ok', { details: chatbot })

  const leftovers = unique(fullText.match(LEFTOVERS) ?? [])
  add('leftovers', leftovers.length ? 'fail' : 'pass', leftovers.length ? 'found' : 'ok', { details: leftovers })

  if (article.hasReviewMarks) add('reviewMarks', 'fail', 'found')

  const unmentioned = findUnmentionedFigures(fullText)
  if (unmentioned) {
    add('figures', unmentioned.length ? 'warn' : 'pass', unmentioned.length ? 'found' : 'ok', { details: unmentioned })
  }

  const sentences = splitSentences(body)
  if (sentences.length >= 20) {
    const average = Math.round(sentences.reduce((sum, item) => sum + countWords(item), 0) / sentences.length)
    const tooLong = average > TYPICAL.sentenceWords
    const longest = sentences
      .filter((sentence) => countWords(sentence) > 45 && countWords(sentence) < 120)
      .sort((a, b) => countWords(b) - countWords(a))
      .slice(0, 3)
      .map((sentence) => shorten(sentence, 260))
    add('sentences', tooLong ? 'warn' : 'pass', tooLong ? 'long' : 'ok', {
      values: { average, max: TYPICAL.sentenceWords },
      details: longest,
    })
  }

  if (isEnglish) {
    const cliches = (body.match(AI_CLICHES) ?? []).map((phrase) => phrase.toLowerCase())
    const many = cliches.length >= 5
    add('cliches', many ? 'warn' : 'pass', many ? 'found' : 'ok', {
      values: { count: cliches.length },
      details: many ? unique(cliches) : undefined,
    })
  }
  return results
}

/** Entries the text never cites, and citations that are not in the list. */
export function matchCitations(article: Manuscript): { uncited: string[]; unlisted: string[] } {
  const { references, body } = article
  if (article.citationStyle === 'numeric') {
    return {
      uncited: references.flatMap(({ raw }, index) =>
        article.numericCitations.has(index + 1) ? [] : [`[${index + 1}] ${shorten(raw, 160)}`],
      ),
      unlisted: [...article.numericCitations]
        .filter((number) => number > references.length || number < 1)
        .sort((a, b) => a - b)
        .map((number) => `[${number}]`),
    }
  }

  const text = plain(body)
  const uncited = references
    .filter(({ author, year }) => {
      if (!author || year === undefined) return false
      const name = stem(author)
      for (let at = text.indexOf(name); at >= 0; at = text.indexOf(name, at + 1)) {
        if (text.slice(at, at + 160).includes(String(year))) return false
      }
      return true
    })
    .map(({ raw }) => shorten(raw, 160))

  const entries = references.map(({ raw }) => plain(raw))
  const unlisted = article.authorCitations
    .filter(({ author, year }) => {
      // «(WHO, 2020)» stands in the list under the full name.
      if (author === author.toUpperCase()) return false
      const name = stem(author)
      return !entries.some((entry) => entry.includes(name) && entry.includes(String(year)))
    })
    .map(({ author, year }) => `${author}, ${year}`)
  return { uncited, unlisted }
}

/** Surnames take endings in Russian and Kazakh: «Ивановтың (2020)». */
function stem(author: string): string {
  const name = plain(author).replace(/['’]s$/, '')
  return /[а-яё]/.test(name) ? name.slice(0, Math.max(4, name.length - 2)) : name
}

function countCitations(text: string, article: Manuscript): number {
  if (article.citationStyle === 'numeric') return citationMarks(text).length
  const lower = plain(text)
  return article.authorCitations.filter(
    ({ author, year }) => lower.includes(stem(author)) && lower.includes(String(year)),
  ).length
}

function findDuplicates(references: Reference[]): string[] {
  const seen = new Set<string>()
  const duplicates: string[] = []
  for (const { raw, doi } of references) {
    const key =
      doi?.toLowerCase() ??
      raw
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '')
        .slice(0, 120)
    if (seen.has(key)) duplicates.push(shorten(raw, 160))
    seen.add(key)
  }
  return duplicates
}

const FIGURE_KINDS: [RegExp, (number: string) => string][] = [
  [/\btables?\s+(\d{1,2}(?:\s*(?:,|and|&|[-–])\s*\d{1,2})*)/gi, (number) => `Table ${number}`],
  [/\bfig(?:ures?|s?\.)\s*(\d{1,2}(?:\s*(?:,|and|&|[-–])\s*\d{1,2})*)/gi, (number) => `Figure ${number}`],
  [/таблиц\p{L}{0,3}\s+(\d{1,2})/giu, (number) => `Таблица ${number}`],
  [/рис(?:ун\p{L}{0,4}|\.)\s*(\d{1,2})/giu, (number) => `Рисунок ${number}`],
  [/(\d{1,2})\s*[-–]\s*кесте/giu, (number) => `${number}-кесте`],
  [/(\d{1,2})\s*[-–]\s*сурет/giu, (number) => `${number}-сурет`],
]

/** A number met once is the caption alone: nothing in the text sends the reader to it. */
function findUnmentionedFigures(text: string): string[] | null {
  const missing: string[] = []
  let any = false
  for (const [pattern, label] of FIGURE_KINDS) {
    const counts = new Map<string, number>()
    for (const [, list] of text.matchAll(pattern)) {
      for (const number of list.match(/\d+/g) ?? []) counts.set(number, (counts.get(number) ?? 0) + 1)
    }
    if (counts.size) any = true
    for (const [number, count] of counts) if (count === 1) missing.push(label(number))
  }
  return any ? missing : null
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\b(et al|e\.g|i\.e|cf|vs|Figs?|Eq|No|Dr|Prof)\./gi, '$1')
    .split(/(?<=[.!?])\s+(?=[\p{Lu}"«“(])|\n+/u)
    .map((sentence) => sentence.trim())
    .filter((sentence) => countWords(sentence) >= 4)
}

function around(text: string, pattern: RegExp): string[] {
  const match = pattern.exec(text)
  if (!match) return []
  const from = Math.max(0, match.index - 30)
  return [
    `…${text
      .slice(from, match.index + match[0].length + 60)
      .replace(/\s+/g, ' ')
      .trim()}…`,
  ]
}

function shorten(text: string, length: number): string {
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text
}

function limitDetails(items: string[]): string[] {
  return items.length > DETAILS_LIMIT ? [...items.slice(0, DETAILS_LIMIT), `+${items.length - DETAILS_LIMIT}`] : items
}

function unique(items: string[]): string[] {
  return [...new Set(items)].slice(0, DETAILS_LIMIT)
}
