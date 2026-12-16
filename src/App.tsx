import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties, ReactNode } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import type { Editor, JSONContent } from '@tiptap/core'
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus'
import DragHandle from '@tiptap/extension-drag-handle-react'
import { diffWords } from 'diff'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  Bold,
  BookOpen,
  Bot,
  Braces,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code,
  Code2,
  Columns3,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  FileJson,
  FileText,
  Focus,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  History,
  Image as ImageIcon,
  Info,
  Italic,
  Layers,
  Link2,
  Link2Off,
  List,
  ListChecks,
  ListOrdered,
  ListTree,
  Lock,
  Menu,
  MessageSquarePlus,
  Minus,
  PanelRight,
  PanelRightClose,
  PenTool,
  Plus,
  Quote,
  Redo2,
  Replace,
  RotateCcw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sigma,
  Sparkles,
  Square,
  Strikethrough,
  Table2,
  Trash2,
  Underline,
  Undo2,
  Unlock,
  Upload,
  Users,
  Wand2,
  Workflow,
  X,
} from 'lucide-react'
import { editorExtensions, editorProps, setTocListener } from './editor/extensions'
import type { TocItem } from './editor/extensions'
import { INITIAL_CONTENT } from './editor/content'
import { CollabCaret } from './editor/collab'
import type { CollabPeer } from './editor/collab'
import {
  categories,
  categoryMap,
  featureMap,
  features,
  fullImplementationCount,
  implementationLabels,
  localImplementationCount,
  planTone,
  referenceImplementationCount,
  totalFeatureCount,
} from './catalog'
import type { Feature } from './catalog'
import {
  AiAssistantModal,
  ConversionModal,
  PasteSanitizerModal,
  SnapshotModal,
  formatTime,
} from './components/Modals'
import type { Snapshot } from './components/Modals'
import { editorMarkdown } from './lib/conversion'

type RightTab = 'detail' | 'outline' | 'review' | 'output'
type OutputMode = 'html' | 'json' | 'markdown' | 'text'
type CommentThread = {
  id: string
  quote: string
  body: string
  author: string
  createdAt: number
  resolved: boolean
}
type Revision = {
  id: string
  before: string
  after: string
  createdAt: number
  status: 'pending' | 'accepted' | 'rejected'
}

export type TiptapAtlasChange = {
  html: string
  json: JSONContent
  text: string
}

export type TiptapAtlasProps = {
  /** Extra class name for the component's outer wrapper. */
  className?: string
  /** Extra inline styles for the outer wrapper. `height` is applied before `style`, so `style.height` wins. */
  style?: CSSProperties
  /** Height of the editor workbench. Accepts a number (pixels) or any CSS height. Defaults to `100vh`. */
  height?: number | string
  /** Initial document used when no saved document exists for `storageKeyPrefix`. Defaults to the built-in demo document. */
  initialContent?: string | JSONContent
  /** Prefix used for the workbench's localStorage keys. Defaults to `tiptap-atlas`. */
  storageKeyPrefix?: string
  /** Initial title when no saved title exists. */
  defaultTitle?: string
  /** Called whenever the document changes. */
  onChange?: (change: TiptapAtlasChange) => void
  /** Called once the Tiptap editor instance is ready. */
  onReady?: (editor: Editor) => void
}

const DEFAULT_STORAGE_PREFIX = 'tiptap-atlas'

function buildStorageKey(prefix: string) {
  const normalized = prefix.trim().replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || DEFAULT_STORAGE_PREFIX
  return {
    doc: `${normalized}-doc-v2`,
    title: `${normalized}-title-v2`,
    snapshots: `${normalized}-snapshots-v2`,
    comments: `${normalized}-comments-v2`,
  }
}

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function readStoredText(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function deriveOutline(editor: Editor): TocItem[] {
  const items: TocItem[] = []
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'heading') {
      items.push({
        id: String(node.attrs.id ?? `heading-${pos}`),
        text: node.textContent || '未命名标题',
        level: Number(node.attrs.level ?? 1),
        itemIndex: items.length,
      })
    }
    return true
  })
  return items
}

function findCommentRange(editor: Editor, id: string): { from: number; to: number } | null {
  let found: { from: number; to: number } | null = null
  editor.state.doc.descendants((node, pos) => {
    if (found || !node.isText) return
    const mark = node.marks.find((candidate) => candidate.type.name === 'comment' && candidate.attrs.id === id)
    if (mark) found = { from: pos, to: pos + node.nodeSize }
  })
  return found
}

function removeCommentMark(editor: Editor, id: string) {
  const ranges: Array<{ from: number; to: number }> = []
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText) return
    if (node.marks.some((mark) => mark.type.name === 'comment' && mark.attrs.id === id)) {
      ranges.push({ from: pos, to: pos + node.nodeSize })
    }
  })
  if (!ranges.length) return
  const tr = editor.state.tr
  ranges.forEach((range) => tr.removeMark(range.from, range.to, editor.schema.marks.comment))
  editor.view.dispatch(tr)
}

function replaceFirstText(editor: Editor, before: string, after: string): boolean {
  if (!before.trim()) return false
  let target: { from: number; to: number } | null = null
  editor.state.doc.descendants((node, pos) => {
    if (target || !node.isText || !node.text) return
    const index = node.text.indexOf(before)
    if (index >= 0) target = { from: pos + index, to: pos + index + before.length }
  })
  const found = target as { from: number; to: number } | null
  if (!found) return false
  editor.chain().focus().insertContentAt({ from: found.from, to: found.to }, after).run()
  return true
}

function createBeepDataUrl() {
  const sampleRate = 22050
  const duration = 0.55
  const sampleCount = Math.floor(sampleRate * duration)
  const buffer = new ArrayBuffer(44 + sampleCount * 2)
  const view = new DataView(buffer)
  const writeString = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index))
    }
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + sampleCount * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, sampleCount * 2, true)
  for (let index = 0; index < sampleCount; index += 1) {
    const time = index / sampleRate
    const envelope = Math.min(1, index / 800) * Math.max(0, 1 - index / sampleCount)
    const wave = Math.sin(2 * Math.PI * 440 * time) + 0.35 * Math.sin(2 * Math.PI * 660 * time)
    view.setInt16(44 + index * 2, Math.round(wave * envelope * 12000), true)
  }
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return `data:audio/wav;base64,${window.btoa(binary)}`
}

function insertDetailsBlock(editor: Editor) {
  const content: JSONContent = {
    type: 'details',
    content: [
      {
        type: 'detailsSummary',
        content: [{ type: 'text', text: '点击展开更多说明' }],
      },
      {
        type: 'detailsContent',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: '这是 Details 扩展的可折叠内容块，点击摘要行即可展开或收起。' }],
          },
        ],
      },
    ],
  }
  editor.chain().focus().insertContent(content).run()
}

function insertLockedSection(editor: Editor) {
  const content: JSONContent = {
    type: 'lockedSection',
    attrs: { locked: true, title: '受保护章节' },
    content: [
      {
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: '受保护章节 · 编辑保护' }],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: '这段内容处于锁定状态：普通编辑会被事务过滤器拦截。点击章节栏的“解锁”按钮后即可修改，再次锁定即可恢复保护。' },
        ],
      },
    ],
  }
  editor.chain().focus().insertContent(content).run()
}

function ToolbarButton({
  title,
  onClick,
  active = false,
  disabled = false,
  children,
  className = '',
}: {
  title: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      className={`tool-btn ${active ? 'is-active' : ''} ${className}`}
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function BackdropModal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal-card modal-card--sm" onMouseDown={(event) => event.stopPropagation()}>
        <div className="simple-modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default function TiptapAtlas({
  className = '',
  style,
  height = '100vh',
  initialContent: initialContentProp = INITIAL_CONTENT,
  storageKeyPrefix = DEFAULT_STORAGE_PREFIX,
  defaultTitle = 'Tiptap 全功能逆向笔记',
  onChange,
  onReady,
}: TiptapAtlasProps = {}) {
  const [storageKey] = useState(() => buildStorageKey(storageKeyPrefix))
  const [initialContent] = useState<string | JSONContent>(() => readStoredText(storageKey.doc, '') || initialContentProp)
  const [title, setTitle] = useState(() => readStoredText(storageKey.title, defaultTitle))
  const [snapshots, setSnapshots] = useState<Snapshot[]>(() => readStored<Snapshot[]>(storageKey.snapshots, []))
  const [comments, setComments] = useState<CommentThread[]>(() => readStored<CommentThread[]>(storageKey.comments, []))
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [outline, setOutline] = useState<TocItem[]>([])
  const [selectedFeatureId, setSelectedFeatureId] = useState('document')
  const [rightTab, setRightTab] = useState<RightTab>('detail')
  const [rightOpen, setRightOpen] = useState(true)
  const [leftOpen, setLeftOpen] = useState(true)
  const [filter, setFilter] = useState('')
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [pageView, setPageView] = useState(false)
  const [zenMode, setZenMode] = useState(false)
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved')
  const [uiTick, setUiTick] = useState(0)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [findOpen, setFindOpen] = useState(false)
  const [findTerm, setFindTerm] = useState('')
  const [replaceTerm, setReplaceTerm] = useState('')
  const [outputMode, setOutputMode] = useState<OutputMode>('html')
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentQuote, setCommentQuote] = useState('')
  const [aiOpen, setAiOpen] = useState(false)
  const [snapshotOpen, setSnapshotOpen] = useState(false)
  const [conversionOpen, setConversionOpen] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const toastTimer = useRef<number | null>(null)
  const saveTimer = useRef<number | null>(null)
  const collabTimer = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const onChangeRef = useRef(onChange)
  const onReadyRef = useRef(onReady)
  onChangeRef.current = onChange
  onReadyRef.current = onReady

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3000)
  }, [])

  const editor = useEditor({
    extensions: [...editorExtensions, CollabCaret],
    content: initialContent,
    editorProps,
    onCreate: ({ editor: current }) => {
      setOutline(deriveOutline(current))
      setTocListener((items) => {
        if (items.length) setOutline(items)
      })
      onReadyRef.current?.(current)
    },
    onUpdate: ({ editor: current }) => {
      if (onChangeRef.current) {
        onChangeRef.current({
          html: current.getHTML(),
          json: current.getJSON(),
          text: current.getText(),
        })
      }
      setUiTick((tick) => tick + 1)
      setOutline(deriveOutline(current))
      setSaveState('saving')
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => {
        try {
          window.localStorage.setItem(storageKey.doc, current.getHTML())
        } catch {
          // Local storage can be unavailable in privacy mode; the editor still works.
        }
        setSaveState('saved')
      }, 420)
    },
    onSelectionUpdate: () => setUiTick((tick) => tick + 1),
  })

  useEffect(() => {
    return () => {
      setTocListener(null)
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
      if (collabTimer.current) window.clearInterval(collabTimer.current)
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey.title, title)
    } catch {
      // Ignore storage failures.
    }
  }, [title])

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey.snapshots, JSON.stringify(snapshots))
    } catch {
      // Ignore storage failures.
    }
  }, [snapshots])

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey.comments, JSON.stringify(comments))
    } catch {
      // Ignore storage failures.
    }
  }, [comments])

  useEffect(() => {
    if (!editor) return
    collabTimer.current = window.setInterval(() => {
      const storage = (editor.storage as unknown as { atlasCollabCaret?: { peers: CollabPeer[] } }).atlasCollabCaret
      if (!storage) return
      storage.peers.forEach((peer) => {
        peer.progress = (peer.progress + 0.008 + Math.random() * 0.012) % 1
      })
      const tr = editor.state.tr.setMeta('atlasCollabCaretUpdate', true)
      editor.view.dispatch(tr)
    }, 1800)
    return () => {
      if (collabTimer.current) window.clearInterval(collabTimer.current)
    }
  }, [editor])

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1120px)')
    const sync = () => {
      if (media.matches) {
        setLeftOpen(false)
        setRightOpen(false)
      }
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  const selectedFeature: Feature = featureMap[selectedFeatureId] ?? features[0]

  const filteredCategories = useMemo(() => {
    const query = filter.trim().toLowerCase()
    return categories
      .map((category) => ({
        category,
        items: query
          ? category.features.filter((feature) =>
              [feature.name, feature.en ?? '', feature.description, feature.id, feature.plan]
                .join(' ')
                .toLowerCase()
                .includes(query),
            )
          : category.features,
      }))
      .filter((group) => group.items.length > 0)
  }, [filter])

  const documentText = editor ? editor.getText({ blockSeparator: '\n' }) : ''
  const wordCount = (documentText.match(/[\u3400-\u9fff]|[A-Za-z0-9_]+|[\u3040-\u30ff]/g) ?? []).length
  const charCount = editor ? Number((editor.storage as unknown as { characterCount?: { characters?: () => number } }).characterCount?.characters?.() ?? documentText.length) : 0
  const markdownValue = editor ? editorMarkdown(editor) : ''
  const htmlValue = editor ? editor.getHTML() : ''
  const jsonValue = editor ? JSON.stringify(editor.getJSON(), null, 2) : ''
  const outputValue = outputMode === 'html' ? htmlValue : outputMode === 'json' ? jsonValue : outputMode === 'markdown' ? markdownValue : documentText
  const outlinePreview = outline
  void uiTick

  // -------------------------------------------------------------------------
  // Core actions
  // -------------------------------------------------------------------------

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      showToast(`${label}已复制到剪贴板`)
    } catch {
      showToast('剪贴板不可用，请手动从预览区复制')
    }
  }

  const handleImageFile = (file: File | undefined) => {
    if (!editor || !file) return
    if (!file.type.startsWith('image/')) {
      showToast('请选择图片文件（PNG / JPG / GIF / WebP）')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      editor.chain().focus().insertContent({ type: 'image', attrs: { src: reader.result, alt: file.name, title: file.name } }).run()
      showToast(`已插入图片：${file.name}`)
    }
    reader.readAsDataURL(file)
  }

  const onImageInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleImageFile(event.target.files?.[0])
    event.target.value = ''
  }

  const createLink = () => {
    if (!editor) return
    const previous = String(editor.getAttributes('link').href ?? 'https://')
    const href = window.prompt('输入链接地址', previous)
    if (href === null) return
    const normalized = href.trim()
    if (!normalized) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    if (editor.state.selection.empty) {
      const url = /^https?:\/\//i.test(normalized) ? normalized : `https://${normalized}`
      editor.chain().focus().insertContent(`<a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer nofollow">${url.replace(/</g, '&lt;')}</a>`).run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run()
    }
  }

  const toggleRuby = () => {
    if (!editor) return
    if (editor.state.selection.empty) {
      editor.chain().focus().insertContent('<ruby>漢字<rt>かんじ</rt></ruby>').run()
      showToast('已插入 Ruby 注音示例，选中文本后再次点击可改为注音')
      return
    }
    if (editor.isActive('ruby')) {
      editor.chain().focus().unsetRubyText().run()
    } else {
      editor.chain().focus().toggleRubyText({ rt: 'zhù yīn' }).run()
    }
  }

  const toggleInvisible = () => {
    if (!editor) return
    editor.chain().focus().toggleInvisibleCharacters().run()
    showToast('已切换不可见字符显示（空格、换行、段落标记）')
  }

  const insertToc = () => {
    if (!editor) return
    const items = deriveOutline(editor)
    if (!items.length) {
      showToast('文档中暂无标题，先插入 H1/H2/H3 标题')
      return
    }
    const list = items
      .map((item) => `<li data-level="${item.level}">${item.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</li>`)
      .join('')
    editor.chain().focus().insertContent(`<h2>目录</h2><ol>${list}</ol>`).run()
    showToast('已在光标处插入当前标题大纲快照')
  }

  const addComment = () => {
    if (!editor) return
    const { from, to } = editor.state.selection
    if (from === to) {
      showToast('请先选中要评论的文字，再添加评论')
      return
    }
    const quote = editor.state.doc.textBetween(from, to, ' ')
    const id = `comment-${Date.now().toString(36)}`
    editor.chain().focus().setMark('comment', { id }).run()
    setActiveCommentId(id)
    setCommentQuote(quote)
    setCommentDraft('')
    setRightTab('review')
    setRightOpen(true)
    setLeftOpen(false)
    setUiTick((tick) => tick + 1)
    showToast('已高亮选中文本，请输入评论内容')
  }

  const cancelCommentDraft = () => {
    if (editor && activeCommentId) removeCommentMark(editor, activeCommentId)
    setActiveCommentId(null)
    setCommentDraft('')
    setCommentQuote('')
  }

  const submitComment = () => {
    if (!activeCommentId || !commentDraft.trim()) {
      showToast('请先输入评论内容')
      return
    }
    setComments((previous) => [
      ...previous,
      {
        id: activeCommentId,
        quote: commentQuote,
        body: commentDraft.trim(),
        author: '我',
        createdAt: Date.now(),
        resolved: false,
      },
    ])
    setActiveCommentId(null)
    setCommentDraft('')
    setCommentQuote('')
    showToast('评论线程已创建并保存到本地')
  }

  const resolveComment = (id: string) => {
    if (!editor) return
    removeCommentMark(editor, id)
    setComments((previous) => previous.map((item) => (item.id === id ? { ...item, resolved: true } : item)))
    setUiTick((tick) => tick + 1)
    showToast('评论已标记为解决，文档高亮已移除')
  }

  const deleteComment = (id: string) => {
    if (editor) removeCommentMark(editor, id)
    setComments((previous) => previous.filter((item) => item.id !== id))
    if (activeCommentId === id) {
      setActiveCommentId(null)
      setCommentDraft('')
    }
    showToast('评论线程已删除')
  }

  const jumpToComment = (id: string) => {
    if (!editor) return
    const range = findCommentRange(editor, id)
    if (!range) {
      showToast('该评论对应的文档标记已不存在')
      return
    }
    editor.chain().focus().setTextSelection(range).run()
  }

  const addRevision = (before: string, after: string) => {
    if (!before || !after) return
    setRevisions((previous) => [
      {
        id: `rev-${Date.now().toString(36)}`,
        before,
        after,
        createdAt: Date.now(),
        status: 'pending',
      },
      ...previous,
    ])
    setRightTab('review')
    setRightOpen(true)
    setLeftOpen(false)
    setUiTick((tick) => tick + 1)
  }

  const acceptRevision = (revision: Revision) => {
    if (!editor) return
    const ok = replaceFirstText(editor, revision.before, revision.after)
    if (!ok) {
      showToast('文档中已找不到修订对应的原文，可能已被修改')
      return
    }
    setRevisions((previous) => previous.map((item) => (item.id === revision.id ? { ...item, status: 'accepted' } : item)))
    showToast('修订已接受并应用到文档')
  }

  const rejectRevision = (id: string) => {
    setRevisions((previous) => previous.map((item) => (item.id === id ? { ...item, status: 'rejected' } : item)))
    showToast('修订已拒绝，文档保持不变')
  }

  const createSnapshot = (label: string) => {
    if (!editor) return
    const snapshot: Snapshot = {
      id: `snap-${Date.now().toString(36)}`,
      label: label || `快照 · ${formatTime(Date.now())}`,
      createdAt: Date.now(),
      html: editor.getHTML(),
      text: editor.getText({ blockSeparator: '\n' }),
    }
    setSnapshots((previous) => [...previous, snapshot])
    showToast(`已保存快照：${snapshot.label}`)
  }

  const deleteSnapshot = (id: string) => {
    setSnapshots((previous) => previous.filter((item) => item.id !== id))
    showToast('快照已删除')
  }

  const restoreSnapshot = (snapshot: Snapshot) => {
    if (!editor) return
    editor.chain().focus().setContent(snapshot.html, { emitUpdate: true }).run()
    setSaveState('saving')
    showToast(`已恢复快照：${snapshot.label}`)
  }

  const setSearchAndFind = (term: string) => {
    if (!editor) return
    setFindTerm(term)
    editor.chain().focus().setSearchTerm(term).run()
  }

  const findResultCount = editor
    ? Number((editor.storage as unknown as { findAndReplace?: { results?: unknown[] } }).findAndReplace?.results?.length ?? 0)
    : 0

  const resetDocument = () => {
    if (!editor) return
    if (!window.confirm('确定要将文档恢复为初始示例吗？当前本地内容会被覆盖（但快照仍保留）。')) return
    editor.chain().focus().setContent(initialContentProp, { emitUpdate: true }).run()
    setTitle(defaultTitle)
    setRevisions([])
    setActiveCommentId(null)
    showToast('已恢复初始示例文档')
  }

  const jumpToHeading = (item: TocItem) => {
    if (!editor) return
    const headings = Array.from(editor.view.dom.querySelectorAll('h1,h2,h3,h4'))
    const element = headings[item.itemIndex]
    if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    let seen = 0
    let headingPos = 1
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading') {
        if (seen === item.itemIndex) headingPos = pos + 1
        seen += 1
      }
    })
    editor.chain().focus().setTextSelection(headingPos).run()
  }

  const setHeading = (value: string) => {
    if (!editor) return
    if (value === 'paragraph') {
      editor.chain().focus().setParagraph().run()
    } else {
      editor.chain().focus().toggleHeading({ level: Number(value) as 1 | 2 | 3 | 4 }).run()
    }
  }

  const openImagePicker = () => fileInputRef.current?.click()

  const runFeature = (id: string) => {
    setSelectedFeatureId(id)
    if (!editor) return
    const chain = editor.chain().focus()
    switch (id) {
      case 'ai-client':
        setAiOpen(true)
        break
      case 'comments':
        addComment()
        break
      case 'tracked-changes':
        setRightTab('review')
        setRightOpen(true)
        setLeftOpen(false)
        showToast('右侧“审阅”面板展示评论线程与修订建议队列')
        break
      case 'snapshot-compare':
      case 'compare-inline':
      case 'snapshot':
        setSnapshotOpen(true)
        break
      case 'conversion':
        setConversionOpen(true)
        break
      case 'composable-protection':
        insertLockedSection(editor)
        showToast('已插入受保护章节：锁定状态下事务过滤器会拒绝编辑')
        break
      case 'composable-slots':
        chain.insertContent({ type: 'slot', attrs: { label: '条件内容片段' } }).run()
        showToast('已插入槽位节点：点击 ⟦…⟧ 可重命名')
        break
      case 'diagrams':
        chain.insertContent({ type: 'diagram' }).run()
        showToast('已插入 Mermaid 图表节点，可直接编辑源码')
        break
      case 'whiteboard':
        chain.insertContent({ type: 'whiteboard' }).run()
        showToast('已插入白板节点，可画框、贴便签、自由绘制')
        break
      case 'pages':
        setPageView((value) => !value)
        showToast(pageView ? '已退出分页视图' : '已切换到分页视图；工具栏可插入分页符')
        break
      case 'ruby-text':
        toggleRuby()
        break
      case 'superscript':
        editor.chain().focus().toggleSuperscript().run()
        break
      case 'italic':
        editor.chain().focus().toggleItalic().run()
        break
      case 'bold':
        editor.chain().focus().toggleBold().run()
        break
      case 'highlight':
        editor.chain().focus().toggleHighlight({ color: '#c7f464' }).run()
        break
      case 'font-size':
        editor.chain().focus().setFontSize('20px').run()
        showToast('已将当前文字设为 20px，再次点击可继续作用于其他选区')
        break
      case 'text-align':
        editor.chain().focus().setTextAlign('center').run()
        showToast('已将当前段落居中；工具栏提供左/中/右/两端对齐')
        break
      case 'line-height':
        editor.chain().focus().setLineHeight('1.9').run()
        showToast('已将当前段落行高设为 1.9')
        break
      case 'details':
      case 'details-content':
      case 'details-summary':
        insertDetailsBlock(editor)
        break
      case 'heading':
        editor.chain().focus().toggleHeading({ level: 2 }).run()
        break
      case 'blockquote':
        editor.chain().focus().toggleBlockquote().run()
        break
      case 'document':
        editor
          .chain()
          .focus()
          .insertContent('<h2>新章节标题</h2><p>从这里开始写下一个章节。文档节点是整棵内容树的根。</p>')
          .run()
        break
      case 'horizontal-rule':
        editor.chain().focus().setHorizontalRule().run()
        break
      case 'paragraph':
        editor.chain().focus().setParagraph().run()
        break
      case 'hard-break':
        editor.chain().focus().setHardBreak().run()
        break
      case 'list-kit':
      case 'bullet-list':
        editor.chain().focus().toggleBulletList().run()
        break
      case 'ordered-list':
        editor.chain().focus().toggleOrderedList().run()
        break
      case 'task-list':
      case 'task-item':
        editor.chain().focus().toggleTaskList().run()
        break
      case 'mathematics':
        editor.chain().focus().insertBlockMath({ latex: '\\int_{0}^{\\pi} \\sin(x)\\,dx = 2' }).run()
        break
      case 'twitch':
        editor.chain().focus().setTwitchVideo({ src: 'https://www.twitch.tv/tiptap' } as never).run()
        showToast('已插入 Twitch 嵌入节点（离线时缩略内容需联网加载）')
        break
      case 'youtube':
        editor.chain().focus().setYoutubeVideo({ src: 'https://www.youtube.com/watch?v=ysz5S6PUM-U', width: 640, height: 360 }).run()
        showToast('已插入 YouTube 嵌入节点（离线时缩略内容需联网加载）')
        break
      case 'audio':
        editor.chain().focus().setAudio({ src: createBeepDataUrl() }).run()
        showToast('已插入一段本地生成的提示音音频节点')
        break
      case 'emoji':
        editor
          .chain()
          .focus()
          .insertContent('<span data-type="emoji" data-name="sparkles">✨</span>')
          .run()
        showToast('已插入 Emoji 节点；继续输入 : + 名称可触发表情建议')
        break
      case 'mention':
        editor
          .chain()
          .focus()
          .insertContent('<span data-type="mention" data-id="lin-mo" data-label="林墨">@林墨</span>')
          .run()
        showToast('已插入 Mention 节点；输入 @ 触发成员建议')
        break
      case 'drag-handle-react':
      case 'drag-handle':
        showToast('将鼠标移到段落左侧的 ⋮⋮ 手柄并拖拽，即可重排块级节点')
        break
      case 'drag-handle-vue':
        showToast('工作台运行 React 绑定，拖拽手柄行为与 Vue 版本一致')
        break
      case 'bubble-menu':
        showToast('选中任意文字，顶部会弹出迷你格式工具栏')
        break
      case 'floating-menu':
        showToast('在空段落处会浮出快速插入菜单')
        break
      case 'dropcursor':
        showToast('拖拽块或图片时，蓝色插入指示线来自 Dropcursor')
        break
      case 'gapcursor':
        showToast('点击表格或代码块边缘的间隙即可看到 Gapcursor 调整光标')
        break
      case 'placeholder':
        showToast('清空文档全部内容后，空段落会显示占位提示')
        break
      case 'undo-redo':
        editor.chain().focus().undo().run()
        break
      case 'find-replace':
        setFindOpen((value) => !value)
        break
      case 'invisible-characters':
        toggleInvisible()
        break
      case 'unique-id':
        showToast('UniqueID 已为段落/引用/代码块自动分配本地 ID；导出的 JSON 可见')
        break
      case 'trailing-node':
        showToast('TrailingNode 确保文末始终保留可继续输入的空段落')
        break
      case 'table-of-contents':
        insertToc()
        break
      case 'file-handler':
        openImagePicker()
        break
      case 'paste-handler':
        setPasteOpen(true)
        break
      case 'collaboration-caret': {
        const storage = (editor.storage as unknown as { atlasCollabCaret?: { peers: CollabPeer[] } }).atlasCollabCaret
        if (storage) {
          storage.peers.forEach((peer) => {
            peer.progress = (peer.progress + 0.06) % 1
          })
          editor.view.dispatch(editor.state.tr.setMeta('atlasCollabCaretUpdate', true))
        }
        showToast('协作光标模拟中：彩色光标定期移动，本地替代方案无需服务器')
        break
      }
      case 'markdown':
        setOutputMode('markdown')
        setRightTab('output')
        setRightOpen(true)
        setLeftOpen(false)
        showToast('右侧“输出”面板已切换到 Markdown')
        break
      case 'code-block':
        editor.chain().focus().toggleCodeBlock().run()
        break
      case 'link':
        createLink()
        break
      case 'image':
        openImagePicker()
        break
      case 'table':
        editor.chain().focus().insertTable({ rows: 3, cols: 4, withHeaderRow: true }).run()
        break
      case 'underline':
        editor.chain().focus().toggleUnderline().run()
        break
      case 'strike':
        editor.chain().focus().toggleStrike().run()
        break
      case 'inline-code':
        editor.chain().focus().toggleCode().run()
        break
      case 'subscript':
        editor.chain().focus().toggleSubscript().run()
        break
      case 'character-count':
        showToast(`当前文档：${charCount} 字符 / ${wordCount} 词，上限 20,000 字符`)
        break
      case 'typography':
        showToast('Typography 已启用：输入 --、...、(c)、(r)、(tm) 会智能替换为排版符号')
        break
      default:
        showToast(`已在编辑器中启用：${selectedFeature.name}`)
    }
  }

  const toggleSidebar = () => {
    setLeftOpen((value) => !value)
  }

  const toggleRight = () => {
    setRightOpen((value) => !value)
  }

  return (
    <div
      className={className ? `tiptap-atlas-root ${className}` : 'tiptap-atlas-root'}
      style={{ height: typeof height === 'number' ? `${height}px` : height, ...style }}
      data-tiptap-atlas=""
    >
    <div className={`app-shell ${zenMode ? 'is-zen' : ''} ${pageView ? 'is-page-view' : ''} ${leftOpen ? 'left-open' : ''} ${rightOpen ? 'right-open' : ''}`} data-editor-version={uiTick}>
      <header className="topbar">
        <div className="topbar__left">
          <button className="icon-btn topbar__menu" onClick={toggleSidebar} title="展开/收起功能图谱" aria-label="展开或收起左侧功能图谱">
            <Menu size={18} />
          </button>
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">
              T
            </span>
            <span className="brand__word">
              <strong>Tiptap</strong>
              <small>FEATURE ATLAS</small>
            </span>
          </div>
          <span className="topbar__divider" />
          <input
            className="doc-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-label="文档标题"
            placeholder="无标题文稿"
          />
        </div>
        <div className="topbar__center">
          <span className={`save-pill ${saveState === 'saving' ? 'is-saving' : ''}`}>
            <span className="save-pill__dot" />
            {saveState === 'saving' ? '正在保存…' : '本地已保存'}
          </span>
        </div>
        <div className="topbar__right">
          <button className="icon-btn" title="键盘快捷键" onClick={() => setShortcutsOpen(true)} aria-label="键盘快捷键">
            <Info size={17} />
          </button>
          <button className={`icon-btn ${zenMode ? 'is-active' : ''}`} title="专注模式" onClick={() => setZenMode((value) => !value)} aria-label="切换专注模式">
            <Focus size={17} />
          </button>
          <button className={`icon-btn ${rightOpen ? 'is-active' : ''}`} title="右侧面板" onClick={toggleRight} aria-label="切换右侧面板">
            <PanelRight size={17} />
          </button>
          <button className="btn btn--ghost" onClick={() => setAiOpen(true)}>
            <Sparkles size={15} /> AI 助手
          </button>
          <button className="btn btn--ghost" onClick={() => setSnapshotOpen(true)}>
            <History size={15} /> 快照
          </button>
          <button className="btn btn--dark" onClick={() => setConversionOpen(true)}>
            <ArrowLeftRight size={15} /> 导入 / 导出
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className={`left-panel ${leftOpen ? 'is-open' : ''}`} aria-label="功能图谱">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">FEATURE MAP</span>
              <h1>功能图谱</h1>
            </div>
            <span className="count-chip">{totalFeatureCount}</span>
          </div>
          <div className="search-box">
            <Search size={15} />
            <input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={`搜索 ${totalFeatureCount} 个功能、扩展或计划…`} aria-label="搜索功能" />
            {filter ? (
              <button className="search-box__clear" onClick={() => setFilter('')} aria-label="清空搜索">
                <X size={13} />
              </button>
            ) : null}
          </div>
          <div className="stat-strip">
            <div>
              <strong>{fullImplementationCount}</strong>
              <span>可直接运行</span>
            </div>
            <div>
              <strong>{localImplementationCount}</strong>
              <span>本地替代</span>
            </div>
            <div>
              <strong>{referenceImplementationCount}</strong>
              <span>架构参考</span>
            </div>
            <div>
              <strong>{totalFeatureCount}</strong>
              <span>功能条目</span>
            </div>
          </div>
          <div className="category-scroll">
            {filteredCategories.map(({ category, items }) => {
              const isCollapsed = !filter && collapsed[category.id]
              return (
                <section key={category.id} className="category-group">
                  <button
                    className="category-header"
                    onClick={() => setCollapsed((previous) => ({ ...previous, [category.id]: !previous[category.id] }))}
                    aria-expanded={!isCollapsed}
                  >
                    {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    <span className="category-header__label">{category.label}</span>
                    <span className="category-header__count">{items.length}</span>
                  </button>
                  {!isCollapsed ? (
                    <div className="category-items">
                      <p className="category-hint">{category.hint}</p>
                      {items.map((feature) => (
                        <div key={feature.id} className={`feature-row ${selectedFeatureId === feature.id ? 'is-selected' : ''}`} data-feature={feature.id}>
                          <button className="feature-row__main" onClick={() => runFeature(feature.id)} title={`点击执行：${feature.name}`}>
                            <span className={`impl-dot impl-dot--${feature.implementation}`} />
                            <span className="feature-row__copy">
                              <strong>{feature.name}</strong>
                              <small>{feature.en ?? feature.plan}</small>
                            </span>
                            <Plus size={13} className="feature-row__plus" />
                          </button>
                          <button
                            className="feature-row__info"
                            aria-label={`查看 ${feature.name} 详情`}
                            title="查看详情"
                            onClick={() => {
                              setSelectedFeatureId(feature.id)
                              setRightTab('detail')
                              setRightOpen(true)
                            }}
                          >
                            <Info size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </section>
              )
            })}
            {filteredCategories.length === 0 ? (
              <div className="empty-state">
                <Search size={20} />
                <p>没有匹配的功能</p>
                <button className="btn btn--soft" onClick={() => setFilter('')}>清空搜索</button>
              </div>
            ) : null}
          </div>
          <div className="legend">
            <span><i className="impl-dot impl-dot--full" /> 可直接运行</span>
            <span><i className="impl-dot impl-dot--local" /> 本地替代</span>
            <span><i className="impl-dot impl-dot--reference" /> 参考</span>
          </div>
        </aside>

        <main className="center-stage">
          <div className="toolbar-wrap">
            <div className="toolbar" role="toolbar" aria-label="格式工具栏">
              <ToolbarButton title="撤销 (Ctrl+Z)" onClick={() => editor?.chain().focus().undo().run()} disabled={!editor?.can().undo()}>
                <Undo2 size={16} />
              </ToolbarButton>
              <ToolbarButton title="重做 (Ctrl+Shift+Z)" onClick={() => editor?.chain().focus().redo().run()} disabled={!editor?.can().redo()}>
                <Redo2 size={16} />
              </ToolbarButton>
              <span className="tool-sep" />
              <label className="select-wrap" title="段落样式">
                <select
                  aria-label="段落样式"
                  value={editor?.isActive('heading', { level: 1 }) ? '1' : editor?.isActive('heading', { level: 2 }) ? '2' : editor?.isActive('heading', { level: 3 }) ? '3' : editor?.isActive('heading', { level: 4 }) ? '4' : 'paragraph'}
                  onChange={(event) => setHeading(event.target.value)}
                >
                  <option value="paragraph">正文</option>
                  <option value="1">标题 1</option>
                  <option value="2">标题 2</option>
                  <option value="3">标题 3</option>
                  <option value="4">标题 4</option>
                </select>
                <ChevronDown size={12} />
              </label>
              <ToolbarButton title="粗体 (Ctrl+B)" active={editor?.isActive('bold')} onClick={() => editor?.chain().focus().toggleBold().run()}>
                <Bold size={16} />
              </ToolbarButton>
              <ToolbarButton title="斜体 (Ctrl+I)" active={editor?.isActive('italic')} onClick={() => editor?.chain().focus().toggleItalic().run()}>
                <Italic size={16} />
              </ToolbarButton>
              <ToolbarButton title="下划线 (Ctrl+U)" active={editor?.isActive('underline')} onClick={() => editor?.chain().focus().toggleUnderline().run()}>
                <Underline size={16} />
              </ToolbarButton>
              <ToolbarButton title="删除线" active={editor?.isActive('strike')} onClick={() => editor?.chain().focus().toggleStrike().run()}>
                <Strikethrough size={16} />
              </ToolbarButton>
              <ToolbarButton title="行内代码" active={editor?.isActive('code')} onClick={() => editor?.chain().focus().toggleCode().run()}>
                <Code size={16} />
              </ToolbarButton>
              <ToolbarButton title="高亮" active={editor?.isActive('highlight')} onClick={() => editor?.chain().focus().toggleHighlight({ color: '#c7f464' }).run()}>
                <Highlighter size={16} />
              </ToolbarButton>
              <ToolbarButton title="下标" active={editor?.isActive('subscript')} onClick={() => editor?.chain().focus().toggleSubscript().run()}>
                <span className="glyph-icon">X<sub>2</sub></span>
              </ToolbarButton>
              <ToolbarButton title="上标" active={editor?.isActive('superscript')} onClick={() => editor?.chain().focus().toggleSuperscript().run()}>
                <span className="glyph-icon">X<sup>2</sup></span>
              </ToolbarButton>
              <ToolbarButton title="Ruby 注音" active={editor?.isActive('ruby')} onClick={toggleRuby}>
                <span className="glyph-icon">文<small>A</small></span>
              </ToolbarButton>
              <label className="color-tool" title="文字颜色">
                <span>A</span>
                <input
                  type="color"
                  aria-label="文字颜色"
                  defaultValue="#1f5f46"
                  onChange={(event) => editor?.chain().focus().setColor(event.target.value).run()}
                />
              </label>
              <span className="tool-sep" />
              <ToolbarButton title="链接" active={editor?.isActive('link')} onClick={createLink}>
                <Link2 size={16} />
              </ToolbarButton>
              <ToolbarButton title="移除链接" onClick={() => editor?.chain().focus().extendMarkRange('link').unsetLink().run()}>
                <Link2Off size={16} />
              </ToolbarButton>
              <ToolbarButton title="无序列表" active={editor?.isActive('bulletList')} onClick={() => editor?.chain().focus().toggleBulletList().run()}>
                <List size={16} />
              </ToolbarButton>
              <ToolbarButton title="有序列表" active={editor?.isActive('orderedList')} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
                <ListOrdered size={16} />
              </ToolbarButton>
              <ToolbarButton title="任务列表" active={editor?.isActive('taskList')} onClick={() => editor?.chain().focus().toggleTaskList().run()}>
                <ListChecks size={16} />
              </ToolbarButton>
              <ToolbarButton title="引用块" active={editor?.isActive('blockquote')} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>
                <Quote size={16} />
              </ToolbarButton>
              <ToolbarButton title="代码块" active={editor?.isActive('codeBlock')} onClick={() => editor?.chain().focus().toggleCodeBlock().run()}>
                <Code2 size={16} />
              </ToolbarButton>
              <span className="tool-sep" />
              <ToolbarButton title="左对齐" active={editor?.isActive({ textAlign: 'left' })} onClick={() => editor?.chain().focus().setTextAlign('left').run()}>
                <AlignLeft size={16} />
              </ToolbarButton>
              <ToolbarButton title="居中" active={editor?.isActive({ textAlign: 'center' })} onClick={() => editor?.chain().focus().setTextAlign('center').run()}>
                <AlignCenter size={16} />
              </ToolbarButton>
              <ToolbarButton title="右对齐" active={editor?.isActive({ textAlign: 'right' })} onClick={() => editor?.chain().focus().setTextAlign('right').run()}>
                <AlignRight size={16} />
              </ToolbarButton>
              <ToolbarButton title="两端对齐" active={editor?.isActive({ textAlign: 'justify' })} onClick={() => editor?.chain().focus().setTextAlign('justify').run()}>
                <AlignJustify size={16} />
              </ToolbarButton>
              <ToolbarButton title="行高 1.9" active={editor?.isActive({ lineHeight: '1.9' })} onClick={() => editor?.chain().focus().setLineHeight('1.9').run()}>
                <span className="glyph-icon">↕</span>
              </ToolbarButton>
              <span className="tool-sep" />
              <ToolbarButton title="插入图片" onClick={openImagePicker}>
                <ImageIcon size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入表格" onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 4, withHeaderRow: true }).run()}>
                <Table2 size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入 Mermaid 图表" onClick={() => runFeature('diagrams')}>
                <Workflow size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入白板" onClick={() => runFeature('whiteboard')}>
                <PenTool size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入公式" onClick={() => runFeature('mathematics')}>
                <Sigma size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入折叠块 Details" onClick={() => runFeature('details')}>
                <Layers size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入受保护章节" onClick={() => runFeature('composable-protection')}>
                <Lock size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入槽位" onClick={() => runFeature('composable-slots')}>
                <Braces size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入分页符" onClick={() => editor?.chain().focus().insertContent({ type: 'pageBreak' }).run()}>
                <Square size={14} />
              </ToolbarButton>
              <ToolbarButton title="插入分隔线" onClick={() => editor?.chain().focus().setHorizontalRule().run()}>
                <Minus size={16} />
              </ToolbarButton>
              <ToolbarButton title="插入目录快照" onClick={insertToc}>
                <ListTree size={16} />
              </ToolbarButton>
              <ToolbarButton title="添加评论" active={activeCommentId !== null} onClick={addComment}>
                <MessageSquarePlus size={16} />
              </ToolbarButton>
              <span className="tool-sep" />
              <ToolbarButton title="查找与替换" active={findOpen} onClick={() => setFindOpen((value) => !value)}>
                <Search size={16} />
              </ToolbarButton>
              <ToolbarButton title="显示/隐藏不可见字符" onClick={toggleInvisible}>
                <Eye size={16} />
              </ToolbarButton>
              <ToolbarButton title="分页视图" active={pageView} onClick={() => setPageView((value) => !value)}>
                <Columns3 size={16} />
              </ToolbarButton>
              <ToolbarButton title="恢复初始文档" onClick={resetDocument}>
                <RotateCcw size={15} />
              </ToolbarButton>
              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onImageInputChange} />
            </div>

            {editor?.isActive('table') ? (
              <div className="toolbar toolbar--context">
                <span className="context-label"><Table2 size={13} /> 表格</span>
                <button className="context-btn" onClick={() => editor.chain().focus().addRowBefore().run()}>上方加行</button>
                <button className="context-btn" onClick={() => editor.chain().focus().addRowAfter().run()}>下方加行</button>
                <button className="context-btn" onClick={() => editor.chain().focus().addColumnBefore().run()}>左侧加列</button>
                <button className="context-btn" onClick={() => editor.chain().focus().addColumnAfter().run()}>右侧加列</button>
                <button className="context-btn" onClick={() => editor.chain().focus().deleteRow().run()}>删除行</button>
                <button className="context-btn" onClick={() => editor.chain().focus().deleteColumn().run()}>删除列</button>
                <button className="context-btn" onClick={() => editor.chain().focus().toggleHeaderRow().run()}>切换表头行</button>
                <button className="context-btn context-btn--danger" onClick={() => editor.chain().focus().deleteTable().run()}>删除表格</button>
              </div>
            ) : null}

            {findOpen ? (
              <div className="find-bar">
                <Search size={15} />
                <input
                  autoFocus
                  value={findTerm}
                  onChange={(event) => setSearchAndFind(event.target.value)}
                  placeholder="查找文本…"
                  aria-label="查找文本"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') editor?.chain().focus().goToNextResult().run()
                  }}
                />
                <span className="find-count">{findResultCount} 个结果</span>
                <button className="context-btn" onClick={() => editor?.chain().focus().goToPreviousResult().run()}>上一个</button>
                <button className="context-btn" onClick={() => editor?.chain().focus().goToNextResult().run()}>下一个</button>
                <span className="tool-sep" />
                <Replace size={14} />
                <input
                  value={replaceTerm}
                  onChange={(event) => {
                    setReplaceTerm(event.target.value)
                    editor?.chain().focus().setReplaceTerm(event.target.value).run()
                  }}
                  placeholder="替换为…"
                  aria-label="替换为"
                />
                <button className="context-btn" onClick={() => editor?.chain().focus().replace().run()}>替换</button>
                <button className="context-btn" onClick={() => editor?.chain().focus().replaceAll().run()}>全部替换</button>
                <button className="icon-btn icon-btn--sm" onClick={() => { setFindOpen(false); editor?.chain().focus().clearSearch().run() }} aria-label="关闭查找">
                  <X size={14} />
                </button>
              </div>
            ) : null}
          </div>

          <div className="canvas-scroll">
            <div className="editor-wrap">
              {editor ? (
                <>
                  <EditorContent editor={editor} className="editor-content" />
                  <DragHandle editor={editor}>
                    <button className="drag-handle" type="button" title="拖拽以移动此块" aria-label="拖拽以移动此块">
                      <GripVertical size={16} />
                    </button>
                  </DragHandle>
                  <BubbleMenu editor={editor} className="bubble-menu">
                    <button className={editor.isActive('bold') ? 'is-active' : ''} onClick={() => editor.chain().focus().toggleBold().run()} title="粗体"><Bold size={14} /></button>
                    <button className={editor.isActive('italic') ? 'is-active' : ''} onClick={() => editor.chain().focus().toggleItalic().run()} title="斜体"><Italic size={14} /></button>
                    <button className={editor.isActive('underline') ? 'is-active' : ''} onClick={() => editor.chain().focus().toggleUnderline().run()} title="下划线"><Underline size={14} /></button>
                    <button className={editor.isActive('strike') ? 'is-active' : ''} onClick={() => editor.chain().focus().toggleStrike().run()} title="删除线"><Strikethrough size={14} /></button>
                    <button className={editor.isActive('highlight') ? 'is-active' : ''} onClick={() => editor.chain().focus().toggleHighlight({ color: '#c7f464' }).run()} title="高亮"><Highlighter size={14} /></button>
                    <button className={editor.isActive('code') ? 'is-active' : ''} onClick={() => editor.chain().focus().toggleCode().run()} title="行内代码"><Code size={14} /></button>
                    <span className="bubble-sep" />
                    <button onClick={createLink} title="链接"><Link2 size={14} /></button>
                    <button onClick={addComment} title="评论"><MessageSquarePlus size={14} /></button>
                  </BubbleMenu>
                  <FloatingMenu editor={editor} className="floating-menu">
                    <span className="floating-menu__label">插入</span>
                    <button onClick={() => runFeature('heading')} title="标题"><Heading2 size={14} /></button>
                    <button onClick={() => runFeature('bullet-list')} title="列表"><List size={14} /></button>
                    <button onClick={() => runFeature('diagrams')} title="图表"><Workflow size={14} /></button>
                    <button onClick={() => runFeature('mathematics')} title="公式"><Sigma size={14} /></button>
                    <button onClick={() => runFeature('image')} title="图片"><ImageIcon size={14} /></button>
                  </FloatingMenu>
                </>
              ) : (
                <div className="editor-loading">正在准备编辑器…</div>
              )}
            </div>
          </div>

          <footer className="statusbar">
            <div className="statusbar__left">
              <span>段落 · 可编辑</span>
              <span className="status-dot">·</span>
              <span>{charCount} 字符</span>
              <span>{wordCount} 词</span>
              <span>上限 20,000</span>
            </div>
            <div className="statusbar__center">
              <span className="statusbar__pill"><Users size={13} /> 3 位协作者（本地模拟）</span>
            </div>
            <div className="statusbar__right">
              <span>UTF-8</span>
              <span>Markdown</span>
              <span>Tiptap v3</span>
            </div>
          </footer>
        </main>

        <aside className={`right-panel ${rightOpen ? 'is-open' : ''}`} aria-label="检查器">
          <div className="right-tabs" role="tablist">
            <button className={rightTab === 'detail' ? 'is-active' : ''} onClick={() => setRightTab('detail')} role="tab" title="功能详情"><Info size={15} /> 详情</button>
            <button className={rightTab === 'outline' ? 'is-active' : ''} onClick={() => setRightTab('outline')} role="tab" title="文档大纲"><ListTree size={15} /> 大纲</button>
            <button className={rightTab === 'review' ? 'is-active' : ''} onClick={() => setRightTab('review')} role="tab" title="审阅与修订"><MessageSquarePlus size={15} /> 审阅 <span className="tab-badge">{comments.filter((item) => !item.resolved).length + revisions.filter((item) => item.status === 'pending').length}</span></button>
            <button className={rightTab === 'output' ? 'is-active' : ''} onClick={() => setRightTab('output')} role="tab" title="输出预览"><FileCode2 size={15} /> 输出</button>
            <button className="right-tabs__close" onClick={() => setRightOpen(false)} title="收起右侧面板" aria-label="收起右侧面板">
              <PanelRightClose size={15} />
            </button>
          </div>

          {rightTab === 'detail' ? (
            <div className="right-body">
              <div className="detail-hero">
                <div className="detail-hero__top">
                  <span className={`impl-badge impl-badge--${selectedFeature.implementation}`}>{implementationLabels[selectedFeature.implementation]}</span>
                  <span className={`plan-badge plan-badge--${planTone(selectedFeature.plan)}`}>{selectedFeature.plan}</span>
                </div>
                <span className="eyebrow">{categoryMap[selectedFeature.category]?.label ?? selectedFeature.category}</span>
                <h2>{selectedFeature.name}</h2>
                {selectedFeature.en ? <p className="detail-hero__en">{selectedFeature.en}</p> : null}
                <p className="detail-hero__desc">{selectedFeature.description}</p>
                <button className="btn btn--dark btn--wide" onClick={() => runFeature(selectedFeature.id)}>
                  <Sparkles size={15} /> 在工作台中执行此功能
                </button>
                <a className="detail-doc-link" href={selectedFeature.docs} target="_blank" rel="noopener noreferrer">
                  查看中文文档 <ExternalLink size={13} />
                </a>
              </div>
              {selectedFeature.note ? (
                <div className="detail-note">
                  <ShieldCheck size={15} />
                  <div>
                    <strong>实现说明</strong>
                    <p>{selectedFeature.note}</p>
                  </div>
                </div>
              ) : null}
              <div className="detail-section">
                <h3>功能标识</h3>
                <dl className="meta-list">
                  <div><dt>Feature ID</dt><dd><code>{selectedFeature.id}</code></dd></div>
                  <div><dt>Category</dt><dd><code>{selectedFeature.category}</code></dd></div>
                  <div><dt>Implementation</dt><dd>{implementationLabels[selectedFeature.implementation]}</dd></div>
                  <div><dt>Official</dt><dd>{selectedFeature.official ? '是' : '本地扩展'}</dd></div>
                </dl>
              </div>
              <div className="detail-section">
                <h3>同分类功能</h3>
                <div className="related-list">
                  {(categoryMap[selectedFeature.category]?.features ?? []).map((feature) => (
                    <button
                      key={feature.id}
                      className={`related-item ${feature.id === selectedFeature.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedFeatureId(feature.id)}
                    >
                      <span className={`impl-dot impl-dot--${feature.implementation}`} />
                      {feature.name}
                      <ChevronRight size={13} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {rightTab === 'outline' ? (
            <div className="right-body">
              <div className="right-section-title">
                <div>
                  <span className="eyebrow">DOCUMENT OUTLINE</span>
                  <h3>文档大纲</h3>
                </div>
                <span className="count-chip">{outlinePreview.length}</span>
              </div>
              {outlinePreview.length ? (
                <nav className="outline-list" aria-label="文档大纲">
                  {outlinePreview.map((item) => (
                    <button
                      key={`${item.id}-${item.itemIndex}`}
                      className={`outline-item outline-item--l${Math.min(item.level, 4)}`}
                      onClick={() => jumpToHeading(item)}
                    >
                      <span className="outline-item__level">H{item.level}</span>
                      <span>{item.text}</span>
                    </button>
                  ))}
                </nav>
              ) : (
                <div className="empty-state">
                  <ListTree size={22} />
                  <p>文档中暂无标题</p>
                  <small>插入 H1–H4 标题后，大纲会自动更新</small>
                </div>
              )}
            </div>
          ) : null}

          {rightTab === 'review' ? (
            <div className="right-body">
              {activeCommentId ? (
                <div className="composer-card">
                  <div className="composer-card__head">
                    <MessageSquarePlus size={15} />
                    <strong>新建评论线程</strong>
                  </div>
                  <blockquote>{commentQuote}</blockquote>
                  <textarea
                    autoFocus
                    value={commentDraft}
                    onChange={(event) => setCommentDraft(event.target.value)}
                    placeholder="写下你的建议或问题…"
                    rows={3}
                    onKeyDown={(event) => {
                      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') submitComment()
                    }}
                  />
                  <div className="composer-card__actions">
                    <button className="btn btn--soft" onClick={cancelCommentDraft}>取消</button>
                    <button className="btn btn--dark" onClick={submitComment}><Send size={14} /> 发布评论</button>
                  </div>
                </div>
              ) : null}

              <div className="review-block">
                <div className="right-section-title">
                  <div>
                    <span className="eyebrow">COMMENTS</span>
                    <h3>评论线程</h3>
                  </div>
                  <button className="btn btn--soft btn--sm" onClick={addComment}><Plus size={13} /> 新评论</button>
                </div>
                {comments.length === 0 ? (
                  <div className="empty-state empty-state--compact">
                    <MessageSquarePlus size={21} />
                    <p>还没有评论</p>
                    <small>选中文字后在浮动菜单或工具栏点击评论图标</small>
                  </div>
                ) : null}
                {comments.map((comment) => (
                  <article key={comment.id} className={`comment-card ${comment.resolved ? 'is-resolved' : ''}`}>
                    <div className="comment-card__top">
                      <span className="avatar avatar--me">我</span>
                      <div>
                        <strong>{comment.author}</strong>
                        <small>{formatTime(comment.createdAt)}</small>
                      </div>
                      <span className={`state-tag ${comment.resolved ? 'is-resolved' : ''}`}>{comment.resolved ? '已解决' : '进行中'}</span>
                    </div>
                    <button className="comment-quote" onClick={() => jumpToComment(comment.id)} title="跳转到文档位置">
                      “{comment.quote}”
                    </button>
                    <p>{comment.body}</p>
                    <div className="comment-card__actions">
                      {!comment.resolved ? <button onClick={() => resolveComment(comment.id)}><CheckCheck size={13} /> 解决</button> : null}
                      <button className="is-danger" onClick={() => deleteComment(comment.id)}><Trash2 size={13} /> 删除</button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="review-block">
                <div className="right-section-title">
                  <div>
                    <span className="eyebrow">TRACKED CHANGES</span>
                    <h3>修订建议</h3>
                  </div>
                  <span className="count-chip">{revisions.filter((item) => item.status === 'pending').length}</span>
                </div>
                {revisions.length === 0 ? (
                  <div className="empty-state empty-state--compact">
                    <Wand2 size={21} />
                    <p>暂无修订建议</p>
                    <small>打开 AI 助手，对选中文字执行“精炼选区”并加入修订队列</small>
                  </div>
                ) : null}
                {revisions.map((revision) => (
                  <article key={revision.id} className={`revision-card is-${revision.status}`}>
                    <div className="revision-card__meta">
                      <span className={`state-tag ${revision.status === 'accepted' ? 'is-accepted' : revision.status === 'rejected' ? 'is-rejected' : ''}`}>
                        {revision.status === 'pending' ? '待处理' : revision.status === 'accepted' ? '已接受' : '已拒绝'}
                      </span>
                      <small>{formatTime(revision.createdAt)}</small>
                    </div>
                    <p className="revision-diff">
                      {diffWords(revision.before, revision.after).map((part, index) => (
                        <span key={index} className={part.added ? 'diff-added' : part.removed ? 'diff-removed' : undefined}>
                          {part.value}
                        </span>
                      ))}
                    </p>
                    {revision.status === 'pending' ? (
                      <div className="revision-actions">
                        <button className="btn btn--soft btn--sm" onClick={() => rejectRevision(revision.id)}><X size={13} /> 拒绝</button>
                        <button className="btn btn--dark btn--sm" onClick={() => acceptRevision(revision)}><Check size={13} /> 接受</button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {rightTab === 'output' ? (
            <div className="right-body output-panel">
              <div className="right-section-title">
                <div>
                  <span className="eyebrow">OUTPUT INSPECTOR</span>
                  <h3>实时输出</h3>
                </div>
                <button className="btn btn--soft btn--sm" onClick={() => copyText(outputValue, outputMode === 'html' ? 'HTML ' : outputMode === 'json' ? 'JSON ' : outputMode === 'markdown' ? 'Markdown ' : '纯文本')}>
                  <Copy size={13} /> 复制
                </button>
              </div>
              <div className="output-tabs">
                {(['html', 'json', 'markdown', 'text'] as OutputMode[]).map((mode) => (
                  <button key={mode} className={outputMode === mode ? 'is-active' : ''} onClick={() => setOutputMode(mode)}>
                    {mode === 'markdown' ? 'MD' : mode.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="output-meta">
                <span><FileCode2 size={13} /> {outputValue.length.toLocaleString()} 字符</span>
                <span>由实时文档状态序列化</span>
              </div>
              <pre className="output-preview" tabIndex={0}>{outputValue || '（空文档）'}</pre>
              <div className="output-foot">
                <button className="btn btn--ghost btn--wide" onClick={() => setConversionOpen(true)}><Download size={14} /> 打开导入 / 导出</button>
              </div>
            </div>
          ) : null}
        </aside>
      </div>

      {toast ? (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} />
          <span>{toast.message}</span>
        </div>
      ) : null}

      <ConversionModal
        open={conversionOpen}
        onClose={() => setConversionOpen(false)}
        editor={editor}
        title={title}
        onSetTitle={setTitle}
        showToast={showToast}
      />
      <AiAssistantModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        editor={editor}
        onAddRevision={addRevision}
        showToast={showToast}
      />
      <SnapshotModal
        open={snapshotOpen}
        onClose={() => setSnapshotOpen(false)}
        editor={editor}
        snapshots={snapshots}
        onCreate={createSnapshot}
        onDelete={deleteSnapshot}
        onRestore={restoreSnapshot}
        showToast={showToast}
      />
      <PasteSanitizerModal
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        editor={editor}
        showToast={showToast}
      />
      <BackdropModal open={shortcutsOpen} title="常用快捷键与提示" onClose={() => setShortcutsOpen(false)}>
        <div className="shortcut-grid">
          <div><kbd>Ctrl</kbd> + <kbd>B</kbd><span>粗体</span></div>
          <div><kbd>Ctrl</kbd> + <kbd>I</kbd><span>斜体</span></div>
          <div><kbd>Ctrl</kbd> + <kbd>U</kbd><span>下划线</span></div>
          <div><kbd>Ctrl</kbd> + <kbd>Z</kbd><span>撤销</span></div>
          <div><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd><span>重做</span></div>
          <div><kbd>@</kbd><span>触发成员提及</span></div>
          <div><kbd>:</kbd><span>触发 Emoji 建议</span></div>
          <div><kbd>---</kbd><span>分隔线</span></div>
          <div><kbd>```</kbd><span>代码块</span></div>
          <div><kbd>#&nbsp;</kbd><span>一级标题</span></div>
          <div><kbd>&gt;&nbsp;</kbd><span>引用块</span></div>
          <div><kbd>Esc</kbd><span>关闭弹窗 / 建议菜单</span></div>
        </div>
        <p className="modal-hint">提示：输入 <code>:smile</code>、<code>@</code>、<code>--</code> 等触发输入规则；所有数据仅保存在当前浏览器。</p>
      </BackdropModal>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        hidden
        onChange={onImageInputChange}
        aria-label="插入图片文件"
      />
      <div className="left-scrim" onClick={() => setLeftOpen(false)} />
    </div>
    </div>
  )
}
