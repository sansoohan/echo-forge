import { isInterjectionOnly } from './dictation'

export interface Subtitle {
  id: number
  start: number
  end: number
  text: string
}

function parseTime(value: string): number {
  const [hours, minutes, seconds, ms] = value
    .replace(',', ':')
    .replace('.', ':')
    .split(':')
    .map(Number)

  return hours * 3600 + minutes * 60 + seconds + ms / 1000
}

export function parseSrt(content: string): Subtitle[] {
  const blocks = content
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n[ \t]*\n+/)

  const subtitles: Subtitle[] = []

  for (const block of blocks) {
    const lines = block.split('\n')

    const timeIndex = lines.findIndex((line) => line.includes('-->'))

    if (timeIndex === -1) continue

    const match = lines[timeIndex].match(/(\d+:\d+:\d+[,.]\d+)\s*-->\s*(\d+:\d+:\d+[,.]\d+)/)

    if (!match) continue

    const start = parseTime(match[1])
    const end = parseTime(match[2])

    const text = lines
      .slice(timeIndex + 1)
      .join('\n')
      .replace(/<[^>]*>/g, '')
      .replace(/\{\\[^}]*\}/g, '')
      .trim()

    if (!text || end <= start) continue

    // Skip subtitles containing only interjections.

    if (isInterjectionOnly(text)) continue

    subtitles.push({
      id: subtitles.length + 1,
      start,
      end,
      text
    })
  }

  return subtitles.sort((a, b) => a.start - b.start)
}
