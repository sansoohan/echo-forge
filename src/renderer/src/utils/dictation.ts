import { diffChars } from 'diff'

// Ignored interjections

const INTERJECTIONS = new Set([
  'ah',
  'aha',
  'ahem',
  'aw',
  'aww',
  'bah',
  'eh',
  'er',
  'erm',
  'ha',
  'hah',
  'haha',
  'hehe',
  'hm',
  'hmm',
  'hmmm',
  'huh',
  'meh',
  'mm',
  'mmm',
  'oh',
  'ooh',
  'aah',
  'oops',
  'ouch',
  'ow',
  'phew',
  'psst',
  'tsk',
  'shh',
  'uh',
  'um',
  'umm',
  'ugh',
  'whoa',
  'woah',
  'wow',
  'whew',
  'yikes',
  'yay',
  'yippee',
  'eek',
  'argh',
  'grr',
  'uhhuh',
  'uhuh',
  'mmhmm',
  'mhm'
])

function normalizeBase(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’‘]/g, '')
    .replace(/[-–—]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function isInterjection(word: string): boolean {
  if (INTERJECTIONS.has(word)) {
    return true
  }

  return /^(a+h+|o+h+|u+h+|u+m+|h+m+|m{2,}|s+h{2,}|g+r{2,}|a+r+g+h+|e{2,}k+|w+o+w+)$/.test(word)
}

export function normalize(text: string): string {
  return normalizeBase(text)
    .split(' ')
    .filter((word) => !isInterjection(word))
    .join(' ')
    .trim()
}

// Skip subtitles consisting only of interjections.

export function isInterjectionOnly(text: string): boolean {
  return normalize(text).length === 0
}

// Check dictation input.

export function checkInput(input: string, answer: string) {
  const actual = normalize(input)
  const expected = normalize(answer)

  let wrong = !expected.startsWith(actual)

  // Ignore partially typed interjections.

  if (wrong && !/\s$/.test(input)) {
    const words = normalizeBase(input).split(' ')
    const lastWord = words.pop() ?? ''

    const partialInterjection =
      lastWord.length > 0 && [...INTERJECTIONS].some((word) => word.startsWith(lastWord))

    if (partialInterjection) {
      const previous = normalize(words.join(' '))

      if (previous === '' || expected === previous || expected.startsWith(previous + ' ')) {
        wrong = false
      }
    }
  }

  return {
    actual,
    expected,
    correct: actual === expected && expected.length > 0,
    wrong
  }
}

// Compare input and answer.

export function getDifferences(input: string, answer: string) {
  const actual = normalize(input)
  const expected = normalize(answer)

  return diffChars(expected, actual)
}
