import {parse} from 'yaml'

const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---[^\S\r\n]*(?:\r?\n|$)/

export function parseFrontmatter(source: string): {
  data: Record<string, unknown>
  content: string
} {
  const match = frontmatterRegex.exec(source)
  if (!match) {
    return {data: {}, content: source}
  }
  const data = parse(match[1] ?? '') as Record<string, unknown> | null
  return {data: data ?? {}, content: source.slice(match[0].length)}
}
