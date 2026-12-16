import { useEffect, useId, useState } from 'react'
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { Lock, LockOpen, Trash2, ExternalLink } from 'lucide-react'
import { removeLockedNode, setLockedNode } from './commands'

let mermaidLoader: Promise<(typeof import('mermaid'))['default']> | null = null

function loadMermaid() {
  if (!mermaidLoader) {
    mermaidLoader = import('mermaid').then((module) => {
      module.default.initialize({
        startOnLoad: false,
        theme: 'base',
        securityLevel: 'strict',
        fontFamily: 'Inter, "Segoe UI", "Microsoft YaHei", sans-serif',
        themeVariables: {
          primaryColor: '#f5f2e9',
          primaryTextColor: '#1e1e1c',
          primaryBorderColor: '#8a8576',
          lineColor: '#68635a',
          secondaryColor: '#d9f99d',
          tertiaryColor: '#fffdf8',
        },
      })
      return module.default
    })
  }
  return mermaidLoader
}

export function DiagramView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const rawId = useId()
  const renderId = `mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const code = String(node.attrs.code ?? '').trim()
    if (!code) {
      setSvg('')
      setError('')
      return
    }
    const timeout = window.setTimeout(async () => {
      try {
        const mermaid = await loadMermaid()
        const result = await mermaid.render(`${renderId}-${Date.now()}`, code)
        if (!cancelled) {
          setSvg(result.svg)
          setError('')
        }
      } catch (cause) {
        if (!cancelled) {
          setSvg('')
          setError(cause instanceof Error ? cause.message : 'Mermaid 渲染失败')
        }
      }
    }, 180)
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [node.attrs.code, renderId])

  return (
    <NodeViewWrapper className="diagram-node" contentEditable={false} data-type="diagram">
      <div className="node-card__head">
        <span className="node-type-pill">图表 · Mermaid</span>
        <span className="node-hint">源码实时渲染</span>
        <button className="node-head-btn" onClick={() => deleteNode()} aria-label="删除图表">
          <Trash2 size={13} />
        </button>
      </div>
      <div className="diagram-node__preview">
        {error ? (
          <div className="diagram-error">
            <strong>无法渲染 Mermaid</strong>
            <span>{error}</span>
          </div>
        ) : svg ? (
          <div className="diagram-svg" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <div className="diagram-placeholder">在下方输入 Mermaid 源码，例如 <code>graph TD; A--&gt;B</code></div>
        )}
      </div>
      <textarea
        className="diagram-node__source"
        aria-label="Mermaid 源码"
        spellCheck={false}
        value={node.attrs.code}
        onChange={(event) => updateAttributes({ code: event.target.value })}
      />
    </NodeViewWrapper>
  )
}

export function LockedSectionView({ node, editor, getPos }: NodeViewProps) {
  const locked = Boolean(node.attrs.locked)
  const pos = getPos()
  const toggle = () => {
    if (typeof pos === 'number') setLockedNode(editor, pos, !locked)
  }
  const remove = () => {
    if (typeof pos === 'number') removeLockedNode(editor, pos)
  }
  return (
    <NodeViewWrapper className={`locked-node ${locked ? 'is-locked' : 'is-unlocked'}`} data-type="lockedSection">
      <div className="locked-node__bar" contentEditable={false}>
        <div className="locked-node__identity">
          {locked ? <Lock size={14} /> : <LockOpen size={14} />}
          <span>{locked ? '受保护章节 · 已锁定' : '受保护章节 · 编辑中'}</span>
          <small>{String(node.attrs.title ?? 'Locked section')}</small>
        </div>
        <div className="locked-node__actions">
          <button className="node-head-btn" onClick={toggle}>
            {locked ? '解锁' : '锁定'}
          </button>
          <button className="node-head-btn node-head-btn--danger" onClick={remove} aria-label="移除受保护章节">
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <NodeViewContent className="locked-node__content" />
    </NodeViewWrapper>
  )
}

export function SlotView({ node, updateAttributes }: NodeViewProps) {
  const label = String(node.attrs.label ?? '插槽')
  return (
    <NodeViewWrapper as="span" className="slot-node" contentEditable={false} data-type="slot">
      <button
        type="button"
        className="slot-node__button"
        title="点击重命名插槽"
        onClick={() => {
          const next = window.prompt('插槽名称', label)
          if (next && next.trim()) updateAttributes({ label: next.trim() })
        }}
      >
        <span className="slot-node__bracket">⟦</span>
        {label}
        <span className="slot-node__bracket">⟧</span>
      </button>
    </NodeViewWrapper>
  )
}

export function ExternalLinkHint({ href }: { href?: string }) {
  return (
    <span className="external-link-hint" title={href}>
      <ExternalLink size={12} />
    </span>
  )
}
