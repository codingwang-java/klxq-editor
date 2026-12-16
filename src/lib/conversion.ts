import { marked } from 'marked'
import TurndownService from 'turndown'
import { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx'
import type { JSONContent } from '@tiptap/core'
import type { Editor } from '@tiptap/core'

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
})

turndown.addRule('strikethrough', {
  filter: (node) => ['DEL', 'S', 'STRIKE'].includes(node.nodeName),
  replacement: (content) => `~~${content}~~`,
})

turndown.addRule('highlight', {
  filter: ['mark'],
  replacement: (content) => `==${content}==`,
})

turndown.addRule('taskItem', {
  filter: (node) =>
    node.nodeName === 'LI' &&
    Boolean(node.querySelector(':scope > input[type="checkbox"]')),
  replacement: (content, node) => {
    const input = (node as HTMLElement).querySelector(':scope > input[type="checkbox"]') as HTMLInputElement | null
    const checked = input?.checked || (node as HTMLElement).getAttribute('data-checked') === 'true'
    const text = content.replace(/^\s*\[[ x]\]\s*/, '').trim()
    return `${checked ? '[x]' : '[ ]'} ${text}\n`
  },
})

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function downloadText(filename: string, text: string, mime = 'text/plain;charset=utf-8') {
  downloadBlob(filename, new Blob([text], { type: mime }))
}

export function markdownToHtml(markdown: string): string {
  const out = marked.parse(markdown, { gfm: true, breaks: false })
  return typeof out === 'string' ? out : ''
}

export function htmlToMarkdown(html: string): string {
  return turndown.turndown(html)
}

export function plainTextToHtml(text: string): string {
  const escape = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => `<p>${escape(block.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

export function sanitizeImportedHtml(html: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  doc
    .querySelectorAll('script,style,meta,link,title,base,noscript,object,embed,form,input,button,textarea,select')
    .forEach((node) => node.remove())
  doc.querySelectorAll('*').forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase()
      if (name.startsWith('on')) element.removeAttribute(attribute.name)
      if ((name === 'href' || name === 'src') && /^\s*(javascript|vbscript|data:text\/html)/i.test(attribute.value)) {
        element.removeAttribute(attribute.name)
      }
    })
  })
  return doc.body.innerHTML
}

export function isTiptapJSON(value: unknown): value is JSONContent {
  if (!value || typeof value !== 'object') return false
  const candidate = value as { type?: unknown; content?: unknown }
  return typeof candidate.type === 'string' && (candidate.content === undefined || Array.isArray(candidate.content))
}

export type ImportResult =
  | { kind: 'html' | 'markdown' | 'text' | 'docx'; html: string }
  | { kind: 'json'; json: JSONContent }

export async function importFile(file: File): Promise<ImportResult> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.docx')) {
    const mammoth = await import('mammoth')
    const arrayBuffer = await file.arrayBuffer()
    const result = await mammoth.convertToHtml({ arrayBuffer })
    return { kind: 'docx', html: sanitizeImportedHtml(result.value) }
  }
  if (name.endsWith('.md') || name.endsWith('.markdown')) {
    return { kind: 'markdown', html: sanitizeImportedHtml(markdownToHtml(await file.text())) }
  }
  if (name.endsWith('.html') || name.endsWith('.htm')) {
    return { kind: 'html', html: sanitizeImportedHtml(await file.text()) }
  }
  if (name.endsWith('.json')) {
    const parsed = JSON.parse(await file.text()) as unknown
    if (!isTiptapJSON(parsed)) throw new Error('这个 JSON 不是 Tiptap 文档结构（缺少 type 字段）')
    return { kind: 'json', json: parsed }
  }
  return { kind: 'text', html: plainTextToHtml(await file.text()) }
}

export function editorMarkdown(editor: Editor): string {
  const getter = (editor as Editor & { getMarkdown?: () => string }).getMarkdown
  if (typeof getter === 'function') {
    try {
      return getter.call(editor)
    } catch {
      // fall through to turndown
    }
  }
  return htmlToMarkdown(editor.getHTML())
}

export function exportFilename(title: string, extension: string) {
  const safe = (title || 'tiptap-atlas').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'tiptap-atlas'
  return `${safe}.${extension}`
}

// ---------------------------------------------------------------------------
// DOCX export
// ---------------------------------------------------------------------------

type InlineMarks = Array<{ type: string; attrs?: Record<string, unknown> }>

function textRun(text: string, marks: InlineMarks = []): TextRun {
  const bold = marks.some((mark) => mark.type === 'bold')
  const italics = marks.some((mark) => mark.type === 'italic')
  const strike = marks.some((mark) => mark.type === 'strike')
  const underline = marks.some((mark) => mark.type === 'underline')
  const code = marks.some((mark) => mark.type === 'code')
  const highlight = marks.some((mark) => mark.type === 'highlight')
  const colorMark = marks.find((mark) => mark.type === 'textStyle')
  const color = typeof colorMark?.attrs?.color === 'string' ? String(colorMark.attrs.color).replace('#', '') : undefined
  return new TextRun({
    text,
    bold,
    italics,
    strike,
    underline: underline ? { type: 'single' } : undefined,
    font: code ? 'Consolas' : undefined,
    color,
    shading: highlight ? { type: 'clear', fill: 'FEF3C7', color: 'auto' } : undefined,
  })
}

function inlineRuns(content: JSONContent[] | undefined): TextRun[] {
  const runs: TextRun[] = []
  for (const node of content ?? []) {
    if (node.type === 'text') {
      runs.push(textRun(node.text ?? '', node.marks))
    } else if (node.type === 'hardBreak') {
      runs.push(new TextRun({ break: 1 }))
    } else if (node.type === 'mention') {
      runs.push(new TextRun({ text: `@${String(node.attrs?.label ?? node.attrs?.id ?? '成员')}`, bold: true, color: '1D4ED8' }))
    } else if (node.type === 'emoji') {
      runs.push(new TextRun({ text: String(node.attrs?.emoji ?? node.attrs?.name ?? '✨') }))
    } else if (node.type === 'inlineMath') {
      runs.push(new TextRun({ text: `$${String(node.attrs?.latex ?? '')}$`, font: 'Cambria Math', italics: true }))
    } else if (node.type === 'slot') {
      runs.push(new TextRun({ text: `⟦${String(node.attrs?.label ?? '插槽')}⟧`, bold: true, color: '7C3AED' }))
    } else if (node.type === 'image') {
      runs.push(new TextRun({ text: '[图片]', italics: true, color: '6B7280' }))
    } else if (node.content?.length) {
      runs.push(...inlineRuns(node.content))
    }
  }
  return runs
}

function headingParagraph(level: number, children: TextRun[]): Paragraph {
  const map: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
    1: HeadingLevel.HEADING_1,
    2: HeadingLevel.HEADING_2,
    3: HeadingLevel.HEADING_3,
    4: HeadingLevel.HEADING_4,
    5: HeadingLevel.HEADING_5,
    6: HeadingLevel.HEADING_6,
  }
  return new Paragraph({
    heading: map[level] ?? HeadingLevel.HEADING_1,
    children: children.length ? children : [new TextRun('')],
    spacing: { before: 260, after: 120 },
  })
}

function listParagraphs(node: JSONContent, depth: number, ordered = false, task = false): Paragraph[] {
  const out: Paragraph[] = []
  let index = 1
  for (const item of node.content ?? []) {
    const prefix = task
      ? item.attrs?.checked
        ? '☑ '
        : '☐ '
      : ordered
        ? `${index++}. `
        : '• '
    const itemBlocks = item.content ?? []
    let putPrefix = true
    for (const block of itemBlocks) {
      if (block.type === 'bulletList' || block.type === 'orderedList' || block.type === 'taskList') {
        out.push(...listParagraphs(block, depth + 1, block.type === 'orderedList', block.type === 'taskList'))
        putPrefix = false
        continue
      }
      const runs = inlineRuns(block.content)
      if (putPrefix) runs.unshift(new TextRun(prefix))
      out.push(
        new Paragraph({
          children: runs.length ? runs : [new TextRun(prefix)],
          indent: { left: 360 * (depth + 1) },
          spacing: { after: 60 },
        }),
      )
      putPrefix = false
    }
  }
  return out
}

function tableForNode(node: JSONContent): Table {
  const rows: TableRow[] = []
  for (const row of node.content ?? []) {
    const cells: TableCell[] = []
    for (const cell of row.content ?? []) {
      const isHeader = cell.type === 'tableHeader'
      cells.push(
        new TableCell({
          children: [
            new Paragraph({
              children: inlineRuns(cell.content?.flatMap((child) => child.content ?? []) ?? []),
              spacing: { after: 0 },
            }),
          ],
          shading: isHeader ? { fill: 'F1F0EA', color: 'auto', type: 'clear' } : undefined,
        }),
      )
    }
    rows.push(new TableRow({ children: cells }))
  }
  return new Table({
    rows,
    width: { size: 100, type: WidthType.PERCENTAGE },
  })
}

function blockNodes(node: JSONContent, depth = 0): Array<Paragraph | Table> {
  switch (node.type) {
    case 'heading':
      return [headingParagraph(Number(node.attrs?.level ?? 1), inlineRuns(node.content))]
    case 'paragraph': {
      const imageOnly = node.content?.some((child) => child.type === 'image')
      return [
        new Paragraph({
          children: inlineRuns(node.content).length ? inlineRuns(node.content) : [new TextRun(imageOnly ? '[图片]' : '')],
          spacing: { after: 140 },
        }),
      ]
    }
    case 'bulletList':
      return listParagraphs(node, depth, false, false)
    case 'orderedList':
      return listParagraphs(node, depth, true, false)
    case 'taskList':
      return listParagraphs(node, depth, false, true)
    case 'blockquote':
      return (node.content ?? []).flatMap((child) => blockNodes(child, depth + 1)).map((child) => {
        if (child instanceof Paragraph) return child
        return new Paragraph({ children: [new TextRun('[表格]')] })
      })
    case 'codeBlock': {
      const lines = (node.content?.map((c) => c.text ?? '').join('') ?? '').split('\n')
      return lines.map(
        (line) =>
          new Paragraph({
            children: [new TextRun({ text: line || ' ', font: 'Consolas', size: 19, color: '374151' })],
            spacing: { after: 0 },
            indent: { left: 240 },
          }),
      )
    }
    case 'horizontalRule':
      return [new Paragraph({ children: [new TextRun('────────────────────')], alignment: 'center', spacing: { before: 120, after: 120 } })]
    case 'details': {
      const out: Array<Paragraph | Table> = []
      let summary = '详情'
      for (const child of node.content ?? []) {
        if (child.type === 'detailsSummary') {
          summary = child.content?.map((item) => item.text ?? '').join('') ?? summary
          out.push(new Paragraph({ children: [new TextRun({ text: `▸ ${summary}`, bold: true })], spacing: { before: 120 } }))
        } else if (child.type === 'detailsContent') {
          out.push(...(child.content ?? []).flatMap((sub) => blockNodes(sub, depth + 1)))
        }
      }
      return out
    }
    case 'table':
      return [tableForNode(node)]
    case 'diagram':
      return [
        new Paragraph({
          children: [textRun('[Mermaid 图表]', [{ type: 'bold' }])],
          spacing: { before: 120, after: 60 },
        }),
        ...String(node.attrs?.code ?? '')
          .split('\n')
          .map((line) => new Paragraph({ children: [new TextRun({ text: line, font: 'Consolas', size: 18, color: '374151' })], spacing: { after: 0 }, indent: { left: 240 } })),
      ]
    case 'whiteboard':
      return [new Paragraph({ children: [textRun('[白板图形 · 在编辑器中打开可交互白板]', [{ type: 'italic' }])] })]
    case 'pageBreak':
      return [new Paragraph({ children: [new TextRun('────────── 分页 ──────────')], alignment: 'center', spacing: { before: 180, after: 180 } })]
    case 'blockMath':
      return [new Paragraph({ children: [new TextRun({ text: `$$${String(node.attrs?.latex ?? '')}$$`, font: 'Cambria Math' })], alignment: 'center', spacing: { before: 140, after: 140 } })]
    case 'lockedSection': {
      const out: Array<Paragraph | Table> = [
        new Paragraph({
          children: [new TextRun({ text: `🔒 ${String(node.attrs?.title ?? '受保护章节')}`, bold: true, color: '92400E' })],
          spacing: { before: 180, after: 80 },
        }),
      ]
      for (const child of node.content ?? []) out.push(...blockNodes(child, depth + 1))
      return out
    }
    default:
      if (node.content?.length) {
        return node.content.flatMap((child) => blockNodes(child, depth))
      }
      return []
  }
}

export function jsonToDocx(json: JSONContent): Document {
  const children: Array<Paragraph | Table> = []
  for (const node of json.content ?? []) {
    children.push(...blockNodes(node))
  }
  if (!children.length) children.push(new Paragraph(''))
  return new Document({
    creator: 'Tiptap Atlas',
    title: 'Tiptap Atlas Document',
    description: 'Exported from a local Tiptap feature atlas.',
    sections: [{ children }],
  })
}

export async function exportDocxBlob(json: JSONContent): Promise<Blob> {
  return Packer.toBlob(jsonToDocx(json))
}

export function printHtmlDocument(title: string, html: string) {
  const frame = document.createElement('iframe')
  frame.style.position = 'fixed'
  frame.style.right = '0'
  frame.style.bottom = '0'
  frame.style.width = '0'
  frame.style.height = '0'
  frame.style.border = '0'
  frame.setAttribute('aria-hidden', 'true')
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc) {
    frame.remove()
    return
  }
  doc.open()
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title.replace(/[<>&]/g, '')}</title>
    <style>
      @page { size: A4; margin: 18mm; }
      body { font-family: Georgia, "Noto Serif SC", "Microsoft YaHei", serif; color: #1e1e1c; line-height: 1.7; font-size: 12pt; }
      h1,h2,h3,h4 { font-family: Inter, "Microsoft YaHei", sans-serif; line-height: 1.3; }
      table { border-collapse: collapse; width: 100%; }
      th,td { border: 1px solid #c8c3b7; padding: 6px 8px; }
      blockquote { border-left: 3px solid #999; margin-left: 0; padding-left: 14px; color: #555; }
      pre { background: #f5f2e9; padding: 12px; border-radius: 6px; white-space: pre-wrap; }
      img { max-width: 100%; }
      a { color: #22543d; }
    </style></head><body>${html}</body></html>`)
  doc.close()
  frame.onload = () => {
    try {
      frame.contentWindow?.focus()
      frame.contentWindow?.print()
    } finally {
      window.setTimeout(() => frame.remove(), 1000)
    }
  }
}
