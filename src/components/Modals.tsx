import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, ReactNode } from 'react'
import type { Editor } from '@tiptap/core'
import { diffWords } from 'diff'
import {
  ArrowRight,
  Bot,
  Camera,
  Check,
  Clock,
  Copy,
  Download,
  FileCode,
  FileJson,
  FileText,
  FileType,
  GitCompare,
  History,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import {
  downloadBlob,
  downloadText,
  editorMarkdown,
  exportDocxBlob,
  exportFilename,
  importFile,
  printHtmlDocument,
} from '../lib/conversion'
import { sanitizePastedHtml } from '../editor/customExtensions'

export interface Snapshot {
  id: string
  label: string
  createdAt: number
  html: string
  text: string
}

export function formatTime(timestamp: number) {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(timestamp))
  } catch {
    return new Date(timestamp).toLocaleString()
  }
}

function ModalHeader({
  eyebrow,
  title,
  subtitle,
  icon,
  onClose,
}: {
  eyebrow: string
  title: string
  subtitle?: string
  icon: ReactNode
  onClose: () => void
}) {
  return (
    <header className="modal-head">
      <div className="modal-head__identity">
        <span className="modal-head__icon">{icon}</span>
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>
      <button className="modal-close" onClick={onClose} aria-label="关闭对话框">
        <X size={18} />
      </button>
    </header>
  )
}

function Modal({
  open,
  onClose,
  children,
  size = 'md',
  label,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
  label: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={`modal-card modal-card--${size}`}>{children}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Conversion
// ---------------------------------------------------------------------------

const FULL_HTML_STYLE = `
  body { max-width: 860px; margin: 48px auto; padding: 0 24px; color: #1f241f; background: #fffdf8;
    font-family: Inter, "Segoe UI", "Noto Sans SC", "Microsoft YaHei", sans-serif; line-height: 1.8; }
  h1,h2,h3,h4 { line-height: 1.28; letter-spacing: -0.015em; }
  a { color: #1f5f46; }
  blockquote { border-left: 3px solid #7c8a6f; margin: 1.4em 0; padding: 0.2em 0 0.2em 1.2em; color: #464b40; }
  pre { background: #f3f0e8; padding: 16px; border-radius: 10px; overflow: auto; }
  code { font-family: "Cascadia Code", Consolas, monospace; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #cfc8b8; padding: 8px 12px; vertical-align: top; }
  img { max-width: 100%; border-radius: 12px; }
  [data-diagram], [data-whiteboard] { border: 1px dashed #bbb; padding: 12px; border-radius: 10px; }
`

function fullHtmlDocument(title: string, html: string) {
  const safeTitle = title.replace(/[<>&]/g, '')
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>${FULL_HTML_STYLE}</style>
</head>
<body>
${html}
</body>
</html>`
}

export function ConversionModal({
  open,
  onClose,
  editor,
  title,
  onSetTitle,
  showToast,
}: {
  open: boolean
  onClose: () => void
  editor: Editor | null
  title: string
  onSetTitle: (title: string) => void
  showToast: (message: string) => void
}) {
  const [tab, setTab] = useState<'export' | 'import'>('export')
  const [busy, setBusy] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [lastImport, setLastImport] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setError('')
      setBusy(null)
    }
  }, [open])

  const exportAs = async (kind: 'docx' | 'html' | 'md' | 'json' | 'txt' | 'pdf') => {
    if (!editor) return
    setBusy(kind)
    try {
      if (kind === 'pdf') {
        printHtmlDocument(title, editor.getHTML())
        showToast('已打开打印 / 另存为 PDF 对话框')
      } else if (kind === 'docx') {
        const blob = await exportDocxBlob(editor.getJSON())
        downloadBlob(exportFilename(title, 'docx'), blob)
        showToast('DOCX 已由浏览器本地生成并下载')
      } else if (kind === 'html') {
        downloadText(exportFilename(title, 'html'), fullHtmlDocument(title, editor.getHTML()), 'text/html;charset=utf-8')
        showToast('完整 HTML 文档已下载')
      } else if (kind === 'md') {
        downloadText(exportFilename(title, 'md'), editorMarkdown(editor), 'text/markdown;charset=utf-8')
        showToast('Markdown 已下载')
      } else if (kind === 'json') {
        downloadText(exportFilename(title, 'json'), JSON.stringify(editor.getJSON(), null, 2), 'application/json;charset=utf-8')
        showToast('Tiptap JSON 文档已下载')
      } else {
        downloadText(exportFilename(title, 'txt'), editor.getText({ blockSeparator: '\n\n' }), 'text/plain;charset=utf-8')
        showToast('纯文本已下载')
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '导出失败'
      setError(message)
      showToast(`导出失败：${message}`)
    } finally {
      setBusy(null)
    }
  }

  const handleImportFile = async (file: File) => {
    if (!editor) return
    setError('')
    setBusy('import')
    try {
      const result = await importFile(file)
      if (result.kind === 'json') {
        editor.commands.setContent(result.json, { emitUpdate: true })
      } else {
        editor.commands.setContent(result.html, { emitUpdate: true })
      }
      const base = file.name.replace(/\.[^.]+$/, '')
      if (base) onSetTitle(base)
      setLastImport(`${file.name} · ${result.kind.toUpperCase()}`)
      showToast(`已导入 ${file.name}（${result.kind.toUpperCase()}）`)
      setTab('export')
      onClose()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '文件导入失败'
      setError(message)
    } finally {
      setBusy(null)
    }
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) void handleImportFile(file)
    event.target.value = ''
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) void handleImportFile(file)
  }

  const exports: Array<{
    kind: 'docx' | 'html' | 'md' | 'json' | 'txt' | 'pdf'
    title: string
    detail: string
    icon: ReactNode
    tone: string
  }> = [
    { kind: 'docx', title: 'DOCX', detail: 'Word 文档 · docx 包', icon: <FileType size={20} />, tone: 'blue' },
    { kind: 'html', title: 'HTML', detail: '完整网页文档', icon: <FileCode size={20} />, tone: 'orange' },
    { kind: 'md', title: 'Markdown', detail: '@tiptap/markdown', icon: <FileText size={20} />, tone: 'green' },
    { kind: 'json', title: 'Tiptap JSON', detail: 'schema 原始结构', icon: <FileJson size={20} />, tone: 'violet' },
    { kind: 'txt', title: '纯文本', detail: 'UTF-8 文本', icon: <FileText size={20} />, tone: 'slate' },
    { kind: 'pdf', title: 'PDF / 打印', detail: '浏览器打印', icon: <Printer size={20} />, tone: 'rose' },
  ]

  return (
    <Modal open={open} onClose={onClose} size="lg" label="导入与导出">
      <ModalHeader
        eyebrow="CONVERSION"
        title="导入、导出与格式转换"
        subtitle="全部在浏览器内完成，文档不会上传到服务器。"
        icon={<ArrowRight size={20} />}
        onClose={onClose}
      />
      <div className="modal-tabs" role="tablist">
        <button className={tab === 'export' ? 'is-active' : ''} onClick={() => setTab('export')} role="tab">
          <Download size={15} /> 导出当前文档
        </button>
        <button className={tab === 'import' ? 'is-active' : ''} onClick={() => setTab('import')} role="tab">
          <Upload size={15} /> 导入文件替换
        </button>
      </div>
      <div className="modal-body">
        {tab === 'export' ? (
          <>
            <div className="conversion-grid">
              {exports.map((item) => (
                <button
                  key={item.kind}
                  className={`conversion-card conversion-card--${item.tone}`}
                  onClick={() => void exportAs(item.kind)}
                  disabled={busy !== null}
                >
                  <span className="conversion-card__icon">
                    {busy === item.kind ? <Loader2 size={20} className="spin" /> : item.icon}
                  </span>
                  <span className="conversion-card__copy">
                    <strong>{item.title}</strong>
                    <small>{item.detail}</small>
                  </span>
                  <Download size={15} className="conversion-card__arrow" />
                </button>
              ))}
            </div>
            <div className="conversion-note">
              <Sparkles size={15} />
              <p>
                导出会保留标题、列表、任务项、表格、代码块、公式、Markdown 文本等结构。DOCX 由 <code>docx</code> 在浏览器内生成；
                图表、白板、嵌入媒体会以可读占位或文本形式落入 Word 文档。
              </p>
            </div>
          </>
        ) : (
          <>
            <div
              className={`import-drop ${dragging ? 'is-dragging' : ''}`}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <span className="import-drop__icon">{busy === 'import' ? <Loader2 className="spin" size={26} /> : <Upload size={26} />}</span>
              <strong>把文件拖到这里，或点击选择</strong>
              <p>支持 Markdown、HTML、TXT、Tiptap JSON 与 DOCX（mammoth 本地解析）</p>
              <button className="btn btn--dark" onClick={() => inputRef.current?.click()} disabled={busy !== null}>
                选择文件
              </button>
              <input
                ref={inputRef}
                type="file"
                accept=".md,.markdown,.html,.htm,.txt,.json,.docx"
                onChange={onFileChange}
                hidden
              />
            </div>
            {lastImport ? <p className="import-last">上次导入：{lastImport}</p> : null}
          </>
        )}
        {error ? <div className="alert alert--danger">{error}</div> : null}
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// AI assistant (local rules, no network)
// ---------------------------------------------------------------------------

type AiMode = 'generic' | 'summary' | 'rewrite' | 'checklist' | 'next'

interface AiResult {
  mode: AiMode
  text: string
  html: string
  range?: { from: number; to: number }
  original?: string
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function localRewrite(text: string) {
  const trimmed = text.trim()
  if (!trimmed) return ''
  let next = trimmed
    .replace(/非常|真的|其实|基本上|总体上来说|总的来说/g, '')
    .replace(/然后/g, '随后')
    .replace(/可以/g, '可')
    .replace(/我们需要/g, '建议')
    .replace(/这将有助于/g, '便于')
    .replace(/进行(?=[\u4e00-\u9fa5])/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  if (next === trimmed) {
    if (/[。！？.!?]$/.test(trimmed)) {
      next = trimmed.replace(/[。！？.!?]$/, '，并确保结论有依据可查。')
    } else {
      next = `${trimmed}，并确保结论有依据可查。`
    }
  }
  return next
}

function summarizeCurrent(editor: Editor) {
  const text = editor.getText({ blockSeparator: '\n' })
  const candidates = text
    .split(/\n+|(?<=[。！？.!?])\s*/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 14 && !/^([0-9]+\.?|[•\-*])\s/.test(line))
  const picked: string[] = []
  for (const line of candidates) {
    if (!picked.some((item) => item.includes(line) || line.includes(item))) picked.push(line)
    if (picked.length >= 4) break
  }
  if (!picked.length) picked.push('当前文档内容较短，可以继续补充目标、范围与下一步行动。')
  const lead = picked[0]
  const bullets = picked.slice(1, 4)
  const html = `<blockquote><p><strong>内容摘要</strong>：${escapeHtml(lead)}</p></blockquote>${
    bullets.length
      ? `<ul>${bullets.map((item) => `<li><p>${escapeHtml(item)}</p></li>`).join('')}</ul>`
      : ''
  }`
  const preview = `内容摘要：${lead}${bullets.length ? `\n\n要点：\n${bullets.map((item) => `• ${item}`).join('\n')}` : ''}`
  return { text: preview, html }
}

function checklistFromPrompt(prompt: string) {
  const custom = prompt
    .replace(/生成|一份|一个|发布|检查|清单|待办|关于|帮我|请|的/g, ' ')
    .split(/[\n,，、;；]+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 3 && item.length <= 48)
  const base = [
    '确认目标、范围与验收标准',
    '核对关键数据、引用与术语',
    '检查标题层级、列表与表格结构',
    '走查桌面与移动端的阅读体验',
    '邀请审阅并处理评论与修订',
    '导出 DOCX / PDF 并归档终稿',
  ]
  const items = (custom.length >= 2 ? [...custom.slice(0, 3), ...base.slice(0, 4)] : base).slice(0, 6)
  const html = `<h3>执行检查清单</h3><ul data-type="taskList">${items
    .map((item) => `<li data-type="taskItem" data-checked="false"><p>${escapeHtml(item)}</p></li>`)
    .join('')}</ul>`
  const preview = `执行检查清单\n${items.map((item) => `☐ ${item}`).join('\n')}`
  return { text: preview, html }
}

function selectionOrParagraph(editor: Editor): { text: string; range?: { from: number; to: number }; context: string } {
  const { from, to } = editor.state.selection
  if (from !== to) {
    return { text: editor.state.doc.textBetween(from, to, ' '), range: { from, to }, context: 'selection' }
  }
  const { $from } = editor.state.selection
  const depth = Math.min($from.depth, 1)
  const start = $from.start(depth)
  const end = $from.end(depth)
  const text = $from.node(depth).textContent
  return { text, range: text ? { from: start, to: end } : undefined, context: 'paragraph' }
}

export function AiAssistantModal({
  open,
  onClose,
  editor,
  onAddRevision,
  showToast,
}: {
  open: boolean
  onClose: () => void
  editor: Editor | null
  onAddRevision: (before: string, after: string) => void
  showToast: (message: string) => void
}) {
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState('')
  const [output, setOutput] = useState('')
  const [result, setResult] = useState<AiResult | null>(null)
  const timerRef = useRef<number | null>(null)

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => {
    if (!open) {
      stopTimer()
      setBusy(false)
      setPhase('')
    }
    return stopTimer
  }, [open])

  const buildResult = (mode: AiMode, rawPrompt: string): AiResult => {
    if (!editor) return { mode: 'generic', text: '', html: '' }
    if (mode === 'summary') {
      const { text, html } = summarizeCurrent(editor)
      return { mode, text, html }
    }
    if (mode === 'checklist') {
      const { text, html } = checklistFromPrompt(rawPrompt)
      return { mode, text, html }
    }
    if (mode === 'rewrite') {
      const { text, range } = selectionOrParagraph(editor)
      const suggestion = localRewrite(text || rawPrompt)
      return {
        mode,
        text: suggestion,
        html: suggestion,
        range,
        original: text,
      }
    }
    if (mode === 'next') {
      const text = `下一步建议：优先补充可验证的示例与边界条件，再邀请一位审阅者检查结构与术语，最后导出一份快照用于对比。`
      return { mode, text, html: `<blockquote><p>${escapeHtml(text)}</p></blockquote>` }
    }
    const topic = rawPrompt.trim() || '新的文档草稿'
    const text = `已围绕「${topic}」生成一段结构建议。\n\n1. 先说明背景与目标，让读者知道这段内容解决什么问题。\n2. 用两到三个要点展开论证，并补充具体例子或数据。\n3. 在结尾给出明确的下一步行动，方便审阅者继续推进。`
    const html = `<h3>${escapeHtml(topic)}</h3><p>先说明背景与目标，让读者知道这段内容解决什么问题。</p><ol><li><p>用两到三个要点展开论证，并补充具体例子或数据。</p></li><li><p>在结尾给出明确的下一步行动，方便审阅者继续推进。</p></li></ol>`
    return { mode, text, html }
  }

  const generate = (mode: AiMode = 'generic', rawPrompt = prompt) => {
    if (!editor || busy) return
    if (!rawPrompt.trim() && (mode === 'generic' || mode === 'checklist')) {
      showToast('先告诉本地助手你想生成什么')
      return
    }
    const built = buildResult(mode, rawPrompt)
    setResult(built)
    setOutput('')
    setBusy(true)
    setPhase(mode === 'rewrite' ? '理解选区并规划改写…' : '整理文档上下文并规划内容…')
    stopTimer()
    let cursor = 0
    window.setTimeout(() => {
      if (timerRef.current !== null) return
      setPhase('流式写入预览…')
      timerRef.current = window.setInterval(() => {
        cursor = Math.min(cursor + 6, built.text.length)
        setOutput(built.text.slice(0, cursor))
        if (cursor >= built.text.length) {
          stopTimer()
          setBusy(false)
          setPhase('已完成 · 由本地规则生成，未发送到网络')
        }
      }, 24)
    }, 520)
  }

  const insertResult = (replaceSelection: boolean) => {
    if (!editor || !result) return
    if (replaceSelection && result.range) {
      editor.chain().focus().insertContentAt(result.range, result.html).run()
      showToast(result.original ? '选区内容已替换，可使用撤销还原' : '内容已插入')
      onClose()
      return
    }
    editor
      .chain()
      .focus()
      .insertContentAt(editor.state.doc.content.size, `<p>${escapeHtml(result.html)}</p>`)
      .run()
    showToast('AI 结果已插入文末')
    onClose()
  }

  const insertRichAtEnd = () => {
    if (!editor || !result) return
    editor.chain().focus().insertContentAt(editor.state.doc.content.size, result.html).run()
    showToast('生成内容已插入文末')
    onClose()
  }

  const quick: Array<{ mode: AiMode; label: string; prompt: string; icon: ReactNode }> = [
    { mode: 'summary', label: '总结当前文档', prompt: '总结当前文档的核心内容', icon: <FileText size={15} /> },
    { mode: 'checklist', label: '生成发布清单', prompt: '生成一份发布前检查清单', icon: <Check size={15} /> },
    { mode: 'rewrite', label: '精炼选区文字', prompt: '把选中的内容改写得更简洁', icon: <Wand2 size={15} /> },
    { mode: 'next', label: '下一步建议', prompt: '根据当前文档给出下一步建议', icon: <ArrowRight size={15} /> },
  ]

  return (
    <Modal open={open} onClose={onClose} size="md" label="本地 AI 助手">
      <ModalHeader
        eyebrow="CLIENT AI TOOLKIT · 本地替代"
        title="本地智能写作助手"
        subtitle="规则式生成 + 流式预览 + 修订队列；不会调用任何外部模型或上传内容。"
        icon={<Bot size={20} />}
        onClose={onClose}
      />
      <div className="modal-body ai-modal">
        <div className="ai-quick">
          {quick.map((item) => (
            <button
              key={item.mode}
              className={`ai-chip ${result?.mode === item.mode ? 'is-active' : ''}`}
              onClick={() => {
                setPrompt(item.prompt)
                generate(item.mode, item.prompt)
              }}
              disabled={busy}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
        <div className="ai-prompt-box">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="例如：生成一份产品发布检查清单，或让助手围绕某个主题起草段落…"
            rows={3}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault()
                generate('generic', prompt)
              }
            }}
          />
          <div className="ai-prompt-actions">
            <span className="ai-local-tag">
              <ShieldCheck size={13} /> 本地规则引擎
            </span>
            <button className="btn btn--dark" onClick={() => generate('generic', prompt)} disabled={busy}>
              {busy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
              {busy ? '生成中…' : '生成草稿'}
            </button>
          </div>
        </div>

        {phase || result ? (
          <div className="ai-result">
            <div className="ai-result__bar">
              <span className="ai-result__status">
                {busy ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />}
                {phase || '生成完成'}
              </span>
              {result ? (
                <div className="ai-result__actions">
                  {result.mode === 'rewrite' ? (
                    <>
                      <button
                        className="btn btn--soft"
                        onClick={() => {
                          if (result.original && result.text && result.original !== result.text) {
                            onAddRevision(result.original, result.text)
                            showToast('改写建议已加入修订队列，可在右侧“审阅”中处理')
                          } else {
                            showToast('建议与原文一致，无需加入修订')
                          }
                        }}
                        disabled={busy}
                      >
                        加入修订队列
                      </button>
                      <button className="btn btn--dark" onClick={() => insertResult(true)} disabled={busy}>
                        替换选区
                      </button>
                    </>
                  ) : (
                    <button className="btn btn--dark" onClick={insertRichAtEnd} disabled={busy}>
                      插入文末
                    </button>
                  )}
                </div>
              ) : null}
            </div>
            <div className="ai-result__text">{output || '正在组织内容…'}</div>
          </div>
        ) : (
          <div className="ai-empty">
            <span className="ai-empty__orb">
              <Sparkles size={22} />
            </span>
            <p>选一段文字后点击“精炼选区文字”，或输入主题生成草稿。生成结果会先以流式文本预览，再由你决定是否插入。</p>
          </div>
        )}
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Snapshots & compare
// ---------------------------------------------------------------------------

export function SnapshotModal({
  open,
  onClose,
  editor,
  snapshots,
  onCreate,
  onDelete,
  onRestore,
  showToast,
}: {
  open: boolean
  onClose: () => void
  editor: Editor | null
  snapshots: Snapshot[]
  onCreate: (label: string) => void
  onDelete: (id: string) => void
  onRestore: (snapshot: Snapshot) => void
  showToast: (message: string) => void
}) {
  const [label, setLabel] = useState('')
  const [beforeId, setBeforeId] = useState('')
  const [afterId, setAfterId] = useState('current')

  useEffect(() => {
    if (!open) return
    setBeforeId((prev) => (snapshots.some((item) => item.id === prev) ? prev : snapshots[0]?.id ?? ''))
  }, [open, snapshots])

  useEffect(() => {
    if (afterId !== 'current' && !snapshots.some((item) => item.id === afterId)) setAfterId('current')
  }, [snapshots, afterId])

  const before = snapshots.find((item) => item.id === beforeId)
  const after = afterId === 'current' ? null : snapshots.find((item) => item.id === afterId)
  const currentText = editor?.getText({ blockSeparator: '\n' }) ?? ''
  const afterText = after ? after.text : currentText
  const beforeText = before?.text ?? ''

  const diff = useMemo(() => diffWords(beforeText, afterText), [beforeText, afterText])
  const added = diff.filter((part) => part.added).reduce((sum, part) => sum + part.value.length, 0)
  const removed = diff.filter((part) => part.removed).reduce((sum, part) => sum + part.value.length, 0)

  const create = () => {
    onCreate(label.trim() || `手动快照 · ${formatTime(Date.now())}`)
    setLabel('')
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" label="快照与版本对比">
      <ModalHeader
        eyebrow="SNAPSHOT · COMPARE"
        title="快照与版本对比"
        subtitle="本地保存版本，逐词查看改动；可一键恢复任意历史快照。"
        icon={<History size={20} />}
        onClose={onClose}
      />
      <div className="modal-body snapshot-layout">
        <aside className="snapshot-side">
          <div className="snapshot-create">
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="为当前版本命名（可选）"
              onKeyDown={(event) => {
                if (event.key === 'Enter') create()
              }}
            />
            <button className="btn btn--dark" onClick={create}>
              <Camera size={15} /> 保存快照
            </button>
          </div>
          <div className="snapshot-list">
            {snapshots.length === 0 ? <p className="snapshot-empty">还没有快照。保存当前版本后即可对比差异。</p> : null}
            {snapshots.map((snapshot, index) => (
              <div key={snapshot.id} className={`snapshot-item ${beforeId === snapshot.id ? 'is-active' : ''}`}>
                <button
                  className="snapshot-item__main"
                  onClick={() => setBeforeId(snapshot.id)}
                  title="设为对比基准 A"
                >
                  <span className="snapshot-item__dot" />
                  <span>
                    <strong>{snapshot.label}</strong>
                    <small>
                      <Clock size={11} /> {formatTime(snapshot.createdAt)} · {snapshot.text.length} 字
                      {index === snapshots.length - 1 ? ' · 最新' : ''}
                    </small>
                  </span>
                </button>
                <div className="snapshot-item__actions">
                  <button
                    className="icon-mini"
                    title="恢复此快照"
                    aria-label={`恢复 ${snapshot.label}`}
                    onClick={() => {
                      onRestore(snapshot)
                      showToast(`已恢复快照：${snapshot.label}`)
                    }}
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    className="icon-mini icon-mini--danger"
                    title="删除此快照"
                    aria-label={`删除 ${snapshot.label}`}
                    onClick={() => onDelete(snapshot.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <section className="snapshot-compare">
          <div className="compare-selects">
            <label>
              <span>基准版本 A</span>
              <select value={beforeId} onChange={(event) => setBeforeId(event.target.value)}>
                {snapshots.length === 0 ? <option value="">（暂无快照）</option> : null}
                {snapshots.map((snapshot) => (
                  <option key={snapshot.id} value={snapshot.id}>
                    {snapshot.label} · {formatTime(snapshot.createdAt)}
                  </option>
                ))}
              </select>
            </label>
            <ArrowRight size={16} />
            <label>
              <span>对比版本 B</span>
              <select value={afterId} onChange={(event) => setAfterId(event.target.value)}>
                <option value="current">当前文档（实时）</option>
                {snapshots.map((snapshot) => (
                  <option key={snapshot.id} value={snapshot.id}>
                    {snapshot.label} · {formatTime(snapshot.createdAt)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="compare-stats">
            <span className="stat-pill stat-pill--green">+ {added} 新增字符</span>
            <span className="stat-pill stat-pill--rose">− {removed} 删除字符</span>
            <span className="stat-pill stat-pill--slate">
              <GitCompare size={13} /> 词级差异 · jsdiff
            </span>
          </div>
          <div className="diff-panel" aria-label="文档差异">
            {!before ? (
              <div className="diff-empty">请先在左侧保存一个快照，再选择基准版本进行对比。</div>
            ) : beforeText === afterText ? (
              <div className="diff-empty">两个版本内容一致，没有检测到差异。</div>
            ) : (
              <p className="diff-text">
                {diff.map((part, index) => (
                  <span
                    key={`${index}-${part.value.slice(0, 8)}`}
                    className={part.added ? 'diff-added' : part.removed ? 'diff-removed' : undefined}
                  >
                    {part.value}
                  </span>
                ))}
              </p>
            )}
          </div>
          <div className="compare-footnote">
            <GitCompare size={14} />
            <span>对比只读取文本，不会修改文档。恢复快照后仍可撤销或从其他快照找回。</span>
          </div>
        </section>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Paste sanitizer lab
// ---------------------------------------------------------------------------

const PASTE_SAMPLE = `<div style="font-family: Arial" onclick="alert('xss')">
  <h3>外部复制内容</h3>
  <p>来自 Google Docs / Word 的 <b>加粗</b> 与 <i>斜体</i> 会被规范化为 strong 与 em。</p>
  <script>alert('blocked')</script>
  <a href="javascript:alert(1)">恶意链接会被移除 href</a>
  <span style="color:red">样式属性会被清洗</span>
</div>`

export function PasteSanitizerModal({
  open,
  onClose,
  editor,
  showToast,
}: {
  open: boolean
  onClose: () => void
  editor: Editor | null
  showToast: (message: string) => void
}) {
  const [source, setSource] = useState(PASTE_SAMPLE)
  const sanitized = useMemo(() => sanitizePastedHtml(source), [source])

  return (
    <Modal open={open} onClose={onClose} size="md" label="粘贴清洗测试">
      <ModalHeader
        eyebrow="PASTE HANDLER · 本地替代"
        title="粘贴清洗实验室"
        subtitle="输入或粘贴任意外部 HTML，查看 transformPastedHTML 清洗后的结果。"
        icon={<ShieldCheck size={20} />}
        onClose={onClose}
      />
      <div className="modal-body paste-lab">
        <div className="paste-columns">
          <label className="paste-field">
            <span>原始 HTML</span>
            <textarea value={source} onChange={(event) => setSource(event.target.value)} rows={9} spellCheck={false} />
          </label>
          <div className="paste-field">
            <span>清洗结果 · 源码</span>
            <pre className="paste-code">{sanitized || '（空）'}</pre>
          </div>
        </div>
        <div className="paste-preview-wrap">
          <span>清洗结果 · 预览</span>
          <div className="paste-preview" dangerouslySetInnerHTML={{ __html: sanitized }} />
        </div>
        <div className="paste-actions">
          <div className="paste-legend">
            <span><Check size={13} /> 移除 script / style / meta / 表单</span>
            <span><Check size={13} /> 拦截 javascript: 与 on* 事件</span>
            <span><Check size={13} /> b → strong，i → em</span>
          </div>
          <button
            className="btn btn--dark"
            onClick={() => {
              if (!editor) return
              editor.chain().focus().insertContent(sanitized).run()
              showToast('清洗后的 HTML 已插入文档')
              onClose()
            }}
          >
            插入清洗结果
          </button>
        </div>
      </div>
    </Modal>
  )
}
