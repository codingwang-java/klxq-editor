import { StarterKit } from '@tiptap/starter-kit'
import { Link } from '@tiptap/extension-link'
import { Highlight } from '@tiptap/extension-highlight'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { TextAlign } from '@tiptap/extension-text-align'
import { Image } from '@tiptap/extension-image'
import { Youtube } from '@tiptap/extension-youtube'
import { Twitch } from '@tiptap/extension-twitch'
import { Audio } from '@tiptap/extension-audio'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details'
import { Mention } from '@tiptap/extension-mention'
import { Emoji, gitHubEmojis } from '@tiptap/extension-emoji'
import { Mathematics } from '@tiptap/extension-mathematics'
import { FindAndReplace } from '@tiptap/extension-find-and-replace'
import { TableOfContents, getHierarchicalIndexes } from '@tiptap/extension-table-of-contents'
import { FileHandler } from '@tiptap/extension-file-handler'
import { CharacterCount } from '@tiptap/extension-character-count'
import { Focus, Placeholder } from '@tiptap/extensions'
import { Typography } from '@tiptap/extension-typography'
import { UniqueID } from '@tiptap/extension-unique-id'
import { InvisibleCharacters } from '@tiptap/extension-invisible-characters'
import { Subscript } from '@tiptap/extension-subscript'
import { Superscript } from '@tiptap/extension-superscript'
import { RubyText } from '@tiptap/extension-ruby-text'
import { NodeRange } from '@tiptap/extension-node-range'
import { Markdown } from '@tiptap/markdown'
import { common, createLowlight } from 'lowlight'
import type { Editor } from '@tiptap/core'
import { customExtensions } from './customExtensions'
import { createSuggestionPopup, mentionPeople } from './suggestions'

const lowlight = createLowlight(common)

export interface TocItem {
  id: string
  text: string
  level: number
  itemIndex: number
}

let tocListener: ((items: TocItem[]) => void) | null = null

export function setTocListener(listener: ((items: TocItem[]) => void) | null) {
  tocListener = listener
}

function insertImageFiles(editor: Editor, files: File[], pos?: number) {
  files.forEach((file) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : ''
      if (!src) return
      if (typeof pos === 'number') {
        editor.chain().focus().insertContentAt(pos, { type: 'image', attrs: { src } }).run()
      } else {
        editor.chain().focus().insertContent({ type: 'image', attrs: { src } }).run()
      }
    }
    reader.readAsDataURL(file)
  })
}

const EMOJI_LIMIT = 24

export const editorExtensions = [
  StarterKit.configure({
    codeBlock: false,
    link: false,
    heading: { levels: [1, 2, 3, 4] },
    dropcursor: { color: '#2563eb', width: 2 },
    trailingNode: {},
  }),
  Link.configure({
    openOnClick: false,
    autolink: true,
    defaultProtocol: 'https',
    HTMLAttributes: { class: 'editor-link', rel: 'noopener noreferrer nofollow', target: '_blank' },
  }),
  Highlight.configure({ multicolor: true }),
  TextStyleKit,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TaskList,
  TaskItem.configure({ nested: true }),
  TableKit.configure({ table: { resizable: true }, tableCell: {}, tableHeader: {}, tableRow: {} }),
  CodeBlockLowlight.configure({ lowlight, defaultLanguage: 'javascript' }),
  Details,
  DetailsSummary,
  DetailsContent,
  Image.configure({ allowBase64: true, HTMLAttributes: { class: 'editor-image' } }),
  Youtube.configure({
    width: 640,
    height: 360,
    nocookie: true,
    controls: true,
    HTMLAttributes: { class: 'yt-embed' },
  }),
  Twitch.configure({
    parent: typeof window !== 'undefined' ? window.location.hostname : 'localhost',
    HTMLAttributes: { class: 'twitch-embed' },
  }),
  Audio.configure({ controls: true, allowBase64: true, HTMLAttributes: { class: 'audio-embed' } }),
  Mathematics.configure({ katexOptions: { throwOnError: false } }),
  Mention.configure({
    HTMLAttributes: { class: 'mention' },
    suggestion: {
      items: ({ query }: { query: string }) => {
        const q = query.trim().toLowerCase()
        return mentionPeople.filter((person) => person.label.toLowerCase().includes(q) || person.id.includes(q))
      },
      render: createSuggestionPopup('mention'),
    } as any,
  }),
  Emoji.configure({
    emojis: gitHubEmojis,
    enableEmoticons: true,
    suggestion: {
      char: ':',
      items: ({ query }: { query: string }) => {
        const q = query.toLowerCase().trim()
        if (!q) return gitHubEmojis.slice(0, EMOJI_LIMIT)
        return gitHubEmojis
          .filter(
            (item) =>
              item.shortcodes?.some((shortcode) => shortcode.includes(q)) ||
              item.name?.toLowerCase().includes(q) ||
              item.tags?.some((tag) => tag.toLowerCase().includes(q)),
          )
          .slice(0, EMOJI_LIMIT)
      },
      render: createSuggestionPopup('emoji'),
      command: ({
        editor,
        range,
        props,
      }: {
        editor: Editor
        range: { from: number; to: number }
        props: { name?: string; shortcodes?: string[] }
      }) => {
        const shortcode = props.shortcodes?.[0] ?? props.name ?? 'grinning'
        editor.chain().focus().deleteRange(range).setEmoji(shortcode).insertContent(' ').run()
      },
    } as any,
  }),
  FindAndReplace.configure({ searchDebounceMs: 0 }),
  TableOfContents.configure({
    getIndex: getHierarchicalIndexes,
    anchorTypes: ['heading'],
    onUpdate: (content) => {
      tocListener?.(
        content.map((item) => ({
          id: item.id,
          text: item.textContent,
          level: item.level,
          itemIndex: item.itemIndex,
        })),
      )
    },
  }),
  FileHandler.configure({
    allowedMimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
    onDrop: (editor, files, pos) => insertImageFiles(editor, files, pos),
    onPaste: (editor, files) => insertImageFiles(editor, files),
    consumePasteEvent: true,
  }),
  CharacterCount.configure({ limit: 20000 }),
  Focus.configure({ className: 'has-focus', mode: 'all' }),
  Placeholder.configure({ placeholder: '开始写作，或从左侧功能图谱插入一个富内容模块…' }),
  Typography,
  UniqueID.configure({ types: ['paragraph', 'blockquote', 'codeBlock'] }),
  InvisibleCharacters.configure({ visible: false }),
  Subscript,
  Superscript,
  RubyText,
  NodeRange,
  Markdown,
  ...customExtensions,
]

export const editorProps = {
  attributes: {
    class: 'tiptap-atlas-editor',
    spellcheck: 'false',
  },
}
