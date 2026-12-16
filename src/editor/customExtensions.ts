import { Extension, Mark, Node, mergeAttributes } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { EditorState, Transaction } from '@tiptap/pm/state'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { ALLOW_LOCKED_META } from './commands'
import { DiagramView, LockedSectionView, SlotView } from './NodeViews'
import { WhiteboardNodeView } from './WhiteboardView'
import { defaultWhiteboardShapes } from './WhiteboardView'

const DEFAULT_DIAGRAM_CODE = `graph TD
  A[需求] --> B(白板)
  B --> C{评审}
  C -->|通过| D[发布]`

export const Diagram = Node.create({
  name: 'diagram',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      code: {
        default: DEFAULT_DIAGRAM_CODE,
        parseHTML: (element) => element.getAttribute('data-code') ?? DEFAULT_DIAGRAM_CODE,
        renderHTML: (attributes) => ({ 'data-code': attributes.code ?? DEFAULT_DIAGRAM_CODE }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-diagram]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-diagram': 'true', class: 'diagram-node' })]
  },

  addNodeView() {
    return ReactNodeViewRenderer(DiagramView)
  },
})

export const Whiteboard = Node.create({
  name: 'whiteboard',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      data: {
        default: JSON.stringify(defaultWhiteboardShapes()),
        parseHTML: (element) => element.getAttribute('data-whiteboard') ?? JSON.stringify(defaultWhiteboardShapes()),
        renderHTML: (attributes) => ({ 'data-whiteboard': attributes.data ?? '' }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-whiteboard]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-whiteboard': 'true', class: 'whiteboard-node' })]
  },

  addNodeView() {
    return ReactNodeViewRenderer(WhiteboardNodeView)
  },
})

export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-page-break': 'true',
        class: 'page-break-node',
        contenteditable: 'false',
      }),
    ]
  },
})

export const Slot = Node.create({
  name: 'slot',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      label: {
        default: '内容片段',
        parseHTML: (element) => element.getAttribute('data-label') ?? element.textContent?.replace(/[⟦⟧]/g, '').trim() ?? '内容片段',
        renderHTML: (attributes) => ({ 'data-label': attributes.label ?? '内容片段' }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-slot]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-slot': 'true', class: 'slot-node' }), `⟦${HTMLAttributes['data-label'] ?? '内容片段'}⟧`]
  },

  addNodeView() {
    return ReactNodeViewRenderer(SlotView)
  },
})

export const CommentMark = Mark.create({
  name: 'comment',
  inclusive: false,
  excludes: '',

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-comment-id'),
        renderHTML: (attributes) => ({ 'data-comment-id': attributes.id }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-comment-id]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'comment-mark' }), 0]
  },
})

const lockedSectionGuardKey = new PluginKey('lockedSectionGuard')

/**
 * A section whose contents are protected by a transaction filter while locked.
 * Unlocking, removing, or any other deliberate change uses ALLOW_LOCKED_META.
 */
export const LockedSection = Node.create({
  name: 'lockedSection',
  group: 'block',
  content: 'block+',
  defining: true,
  isolating: true,
  draggable: true,

  addAttributes() {
    return {
      locked: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-locked') === 'true',
        renderHTML: (attributes) => ({ 'data-locked': attributes.locked ? 'true' : 'false' }),
      },
      title: {
        default: '受保护章节',
        parseHTML: (element) => element.getAttribute('data-title') ?? '受保护章节',
        renderHTML: (attributes) => ({ 'data-title': attributes.title ?? '受保护章节' }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'section[data-locked-section]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['section', mergeAttributes(HTMLAttributes, { 'data-locked-section': 'true', class: 'locked-node' }), 0]
  },

  addNodeView() {
    return ReactNodeViewRenderer(LockedSectionView)
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: lockedSectionGuardKey,
        filterTransaction(transaction: Transaction, state: EditorState) {
          if (transaction.getMeta(ALLOW_LOCKED_META)) return true
          if (!transaction.docChanged) return true
          const lockedRanges: Array<{ from: number; to: number }> = []
          state.doc.descendants((node, pos) => {
            if (node.type.name === 'lockedSection' && node.attrs.locked) {
              lockedRanges.push({ from: pos, to: pos + node.nodeSize })
              return false
            }
            return true
          })
          if (!lockedRanges.length) return true
          for (const step of transaction.steps) {
            let blocked = false
            step.getMap().forEach((oldStart, oldEnd) => {
              const start = oldStart
              const end = oldEnd === oldStart ? oldStart + 1 : oldEnd
              for (const range of lockedRanges) {
                if (start < range.to && end > range.from) blocked = true
              }
            })
            if (blocked) return false
          }
          return true
        },
      }),
    ]
  },
})

const pasteSanitizerKey = new PluginKey('pasteSanitizer')

const ALLOWED_ATTRS = new Set([
  'href',
  'src',
  'alt',
  'title',
  'width',
  'height',
  'colspan',
  'rowspan',
  'start',
  'type',
  'checked',
  'dir',
  'lang',
])

export function sanitizePastedHtml(html: string): string {
  if (!html) return html
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  doc.querySelectorAll('script,style,meta,link,title,base,noscript,object,embed,form,input,button,textarea,select').forEach((node) => node.remove())
  doc.querySelectorAll('*').forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase()
      const value = attribute.value
      if (name === 'href' || name === 'src') {
        if (/^\s*(javascript|vbscript|data:text\/html)/i.test(value)) element.removeAttribute(attribute.name)
        return
      }
      if (name.startsWith('data-')) return
      if (ALLOWED_ATTRS.has(name)) return
      element.removeAttribute(attribute.name)
    })
  })
  const tagMap: Record<string, string> = { b: 'strong', i: 'em' }
  doc.querySelectorAll('b,i').forEach((element) => {
    const replacement = doc.createElement(tagMap[element.tagName.toLowerCase()])
    while (element.firstChild) replacement.appendChild(element.firstChild)
    element.replaceWith(replacement)
  })
  doc.querySelectorAll('span').forEach((span) => {
    if (!span.attributes.length) span.replaceWith(...Array.from(span.childNodes))
  })
  doc.querySelectorAll('div').forEach((div) => {
    if (!div.attributes.length && !div.querySelector('div')) {
      const replacement = doc.createElement('p')
      replacement.append(...Array.from(div.childNodes))
      div.replaceWith(replacement)
    }
  })
  return doc.body.innerHTML
}

export const PasteSanitizer = Extension.create({
  name: 'pasteSanitizer',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: pasteSanitizerKey,
        props: {
          transformPastedHTML(html) {
            return sanitizePastedHtml(html)
          },
        },
      }),
    ]
  },
})

export const customExtensions = [Diagram, Whiteboard, PageBreak, Slot, LockedSection, CommentMark, PasteSanitizer]
