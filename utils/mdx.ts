import {compile} from '@mdx-js/mdx'
import fs from 'fs'
import path from 'path'
import readingTime from 'reading-time'
import remarkGfm from 'remark-gfm'
import getAllFilesRecursively from '~/utils/files'
import {parseFrontmatter} from '~/utils/frontmatter'

const root = process.cwd()

export function getFiles(type: string): string[] {
  const prefixPaths = path.join(root, 'content', type)
  const files = getAllFilesRecursively(prefixPaths)
  // only want to return blog/path and ignore root, replace is needed to work on windows
  return files.map((file: string) => file.slice(prefixPaths.length + 1))
}

export function formatSlug(slug: string): string {
  return slug.replace(/\.(mdx|md)/, '')
}

export function dateSortDesc(a: string, b: string) {
  if (a > b) return -1
  if (a < b) return 1
  return 0
}

export async function getFileBySlug(type: string, slug: string) {
  const mdxPath = path.join(root, 'content', type, `${slug}.mdx`)
  if (!fs.existsSync(mdxPath)) {
    console.error('Error locating MDX')
    return
  }

  const source = fs.readFileSync(mdxPath, 'utf8')
  const {data: frontmatter, content} = parseFrontmatter(source)

  try {
    const code = String(
      await compile(content, {
        outputFormat: 'function-body',
        remarkPlugins: [remarkGfm],
      }),
    )

    return {
      mdxSource: code,
      frontmatter: {
        slug,
        fileName: `${slug}.mdx`,
        readingTime: readingTime(content),
        ...frontmatter,
        date: frontmatter.date
          ? new Date(frontmatter.date as Date).toISOString()
          : '',
      },
    }
  } catch (error) {
    console.error('Error compiling MDX:', error)
    throw error
  }
}

export interface FrontmatterPost {
  datePublished: string
  dateModified: string
  draft: boolean
  slug: string
  title: string
  description: string
  tags: string[]
}

export interface FrontmatterQuote {
  datePublished: string
  dateModified: string
  author: string
  slug: string
  quote: string
  tags: string[]
}

export function getAllPosts() {
  const prefixPaths = path.join(root, 'content/posts')
  const files = getAllFilesRecursively(prefixPaths)
  const posts: FrontmatterPost[] = []

  files.forEach((file: string) => {
    // replace is needed to work on windows
    const fileName = file.slice(prefixPaths.length + 1).replace(/\\/g, '/')
    // remove unexpected file
    if (path.extname(fileName) !== '.md' && path.extname(fileName) !== '.mdx') {
      return
    }
    const source = fs.readFileSync(file, 'utf8')
    const {data: frontmatter} = parseFrontmatter(source)
    if (frontmatter.draft !== true) {
      posts.push({
        datePublished: new Date(
          frontmatter.datePublished as Date,
        ).toISOString(),
        dateModified: new Date(frontmatter.dateModified as Date).toISOString(),
        draft: false,
        slug: formatSlug(fileName),
        title: (frontmatter.title as string) ?? '',
        description: (frontmatter.description as string) ?? '',
        tags: (frontmatter.tags as string[]) ?? [],
      })
    }
  })

  return posts.sort((a, b) => dateSortDesc(a.datePublished, b.datePublished))
}

export function getAllQuotes() {
  const prefixPaths = path.join(root, 'content/quotes')
  const files = getAllFilesRecursively(prefixPaths)
  const quotes: FrontmatterQuote[] = []

  files.forEach((file: string) => {
    const fileName = file.slice(prefixPaths.length + 1).replace(/\\/g, '/')
    if (path.extname(fileName) !== '.md' && path.extname(fileName) !== '.mdx') {
      return
    }
    const source = fs.readFileSync(file, 'utf8')
    const {data: frontmatter} = parseFrontmatter(source)
    if (frontmatter.draft !== true) {
      quotes.push({
        datePublished: new Date(
          frontmatter.datePublished as Date,
        ).toISOString(),
        dateModified: new Date(frontmatter.dateModified as Date).toISOString(),
        author: (frontmatter.author as string) ?? '',
        slug: formatSlug(fileName),
        quote: (frontmatter.quote as string) ?? '',
        tags: (frontmatter.tags as string[]) ?? [],
      })
    }
  })

  return quotes.sort((a, b) => dateSortDesc(b.author, a.author))
}
