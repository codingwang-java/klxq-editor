import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import {
  Circle,
  Download,
  Eraser,
  MousePointer2,
  PenTool,
  Save,
  Square,
  StickyNote,
  Trash2,
  X,
  Minus,
  Type,
} from 'lucide-react'

export const WB_W = 1000
export const WB_H = 620

export type WBShape = {
  id: string
  type: 'rect' | 'ellipse' | 'sticky' | 'line' | 'path'
  x: number
  y: number
  w?: number
  h?: number
  x2?: number
  y2?: number
  points?: number[][]
  color: string
  text?: string
}

type WBTool = 'select' | 'rect' | 'ellipse' | 'sticky' | 'line' | 'pen' | 'text'

export const whiteboardPalette = ['#fde68a', '#fecaca', '#bfdbfe', '#bbf7d0', '#ddd6fe', '#fed7aa', '#ffffff']

export function defaultWhiteboardShapes(): WBShape[] {
  return [
    { id: 'wb-sticky-1', type: 'sticky', x: 72, y: 72, w: 220, h: 150, color: '#fde68a', text: '把想法贴在这里 ✦' },
    { id: 'wb-sticky-2', type: 'sticky', x: 348, y: 250, w: 220, h: 150, color: '#bfdbfe', text: '拖拽、换色、继续编辑' },
    { id: 'wb-rect-1', type: 'rect', x: 650, y: 98, w: 230, h: 130, color: '#ffffff', text: '矩形节点' },
    {
      id: 'wb-path-1',
      type: 'path',
      x: 0,
      y: 0,
      color: '#111827',
      points: [
        [312, 470],
        [380, 438],
        [455, 500],
        [536, 452],
        [610, 486],
      ],
    },
  ]
}

export function parseWhiteboardData(raw: string | null | undefined): WBShape[] {
  if (!raw) return defaultWhiteboardShapes()
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as WBShape[]) : defaultWhiteboardShapes()
  } catch {
    return defaultWhiteboardShapes()
  }
}

const uid = (prefix = 'wb') => `${prefix}-${Math.random().toString(36).slice(2, 9)}`

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function whiteboardToSvg(shapes: WBShape[]) {
  const body = shapes
    .map((shape) => {
      if (shape.type === 'line') {
        return `<line x1="${shape.x}" y1="${shape.y}" x2="${shape.x2 ?? shape.x}" y2="${shape.y2 ?? shape.y}" stroke="${shape.color}" stroke-width="4" stroke-linecap="round"/>`
      }
      if (shape.type === 'path') {
        const points = shape.points ?? []
        if (!points.length) return ''
        const d = `M ${points.map((point) => `${point[0]} ${point[1]}`).join(' L ')}`
        return `<path d="${d}" fill="none" stroke="${shape.color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
      }
      const x = shape.x
      const y = shape.y
      const w = shape.w ?? 150
      const h = shape.h ?? 100
      const text = shape.text
        ? `<foreignObject x="${x + 10}" y="${y + 10}" width="${Math.max(w - 20, 10)}" height="${Math.max(h - 20, 10)}"><div xmlns="http://www.w3.org/1999/xhtml" style="font: 16px system-ui, sans-serif; color: #1f2937; white-space: pre-wrap; overflow: hidden;">${escapeXml(shape.text)}</div></foreignObject>`
        : ''
      if (shape.type === 'ellipse') {
        return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${shape.color}" stroke="#1f2937" stroke-width="1.5"/>${text}`
      }
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${shape.type === 'sticky' ? 2 : 12}" fill="${shape.color}" stroke="#1f2937" stroke-width="1.5"/>${text}`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WB_W}" height="${WB_H}" viewBox="0 0 ${WB_W} ${WB_H}"><rect width="${WB_W}" height="${WB_H}" fill="#fffdf8"/>${body}</svg>`
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function WhiteboardSvg({
  shapes,
  selectedId,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  svgRef,
  interactive = false,
}: {
  shapes: WBShape[]
  selectedId?: string | null
  onPointerDown?: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerMove?: (event: ReactPointerEvent<SVGSVGElement>) => void
  onPointerUp?: (event: ReactPointerEvent<SVGSVGElement>) => void
  svgRef?: React.RefObject<SVGSVGElement | null>
  interactive?: boolean
}) {
  return (
    <svg
      ref={svgRef}
      className={`wb-svg ${interactive ? 'is-editable' : ''}`}
      viewBox={`0 0 ${WB_W} ${WB_H}`}
      role="img"
      aria-label="白板画布"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <defs>
        <pattern id="wb-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e7e3d9" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width={WB_W} height={WB_H} fill="#fffdf8" />
      {interactive ? <rect width={WB_W} height={WB_H} fill="url(#wb-grid)" pointerEvents="none" /> : null}
      {shapes.map((shape) => {
        const selected = selectedId === shape.id
        if (shape.type === 'line') {
          return (
            <g key={shape.id} data-shape-id={shape.id} style={{ cursor: interactive ? 'move' : 'default' }}>
              <line
                x1={shape.x}
                y1={shape.y}
                x2={shape.x2 ?? shape.x}
                y2={shape.y2 ?? shape.y}
                stroke="transparent"
                strokeWidth={18}
              />
              <line
                x1={shape.x}
                y1={shape.y}
                x2={shape.x2 ?? shape.x}
                y2={shape.y2 ?? shape.y}
                stroke={selected ? '#ef4444' : shape.color}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </g>
          )
        }
        if (shape.type === 'path') {
          const points = shape.points ?? []
          if (!points.length) return null
          const d = `M ${points.map((point) => `${point[0]} ${point[1]}`).join(' L ')}`
          return (
            <path
              key={shape.id}
              data-shape-id={shape.id}
              d={d}
              fill="none"
              stroke={selected ? '#ef4444' : shape.color}
              strokeWidth={selected ? 5 : 4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )
        }
        const w = shape.w ?? 150
        const h = shape.h ?? 100
        const common = {
          fill: shape.color,
          stroke: selected ? '#ef4444' : '#1f2937',
          strokeWidth: selected ? 2.5 : 1.5,
          'data-shape-id': shape.id,
        }
        return (
          <g key={shape.id} style={{ cursor: interactive ? 'move' : 'default' }}>
            {shape.type === 'ellipse' ? (
              <ellipse cx={shape.x + w / 2} cy={shape.y + h / 2} rx={w / 2} ry={h / 2} {...common} />
            ) : (
              <rect x={shape.x} y={shape.y} width={w} height={h} rx={shape.type === 'sticky' ? 2 : 12} {...common} />
            )}
            {shape.text ? (
              <foreignObject x={shape.x + 10} y={shape.y + 10} width={Math.max(w - 20, 10)} height={Math.max(h - 20, 10)}>
                <div className="wb-shape-text">{shape.text}</div>
              </foreignObject>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

function WhiteboardEditor({
  initialShapes,
  onSave,
  onClose,
}: {
  initialShapes: WBShape[]
  onSave: (shapes: WBShape[]) => void
  onClose: () => void
}) {
  const [shapes, setShapes] = useState<WBShape[]>(initialShapes)
  const [tool, setTool] = useState<WBTool>('select')
  const [color, setColor] = useState('#fde68a')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null)
  const [drawing, setDrawing] = useState<{ id: string; type: 'line' | 'path' } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const selected = useMemo(() => shapes.find((shape) => shape.id === selectedId) ?? null, [shapes, selectedId])

  const applyShapes = (next: WBShape[]) => setShapes(next)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onSave(shapes)
        onClose()
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        const active = document.activeElement
        if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return
        if (!selectedId) return
        event.preventDefault()
        applyShapes(shapes.filter((shape) => shape.id !== selectedId))
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shapes, selectedId, onSave, onClose])

  const point = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: ((event.clientX - rect.left) / rect.width) * WB_W,
      y: ((event.clientY - rect.top) / rect.height) * WB_H,
    }
  }

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const p = point(event)
    if (tool === 'select') {
      const target = (event.target as Element).closest('[data-shape-id]')
      const id = target?.getAttribute('data-shape-id') ?? null
      setSelectedId(id)
      if (id) {
        const shape = shapes.find((item) => item.id === id)
        if (shape) {
          setDrag({ id, dx: p.x - shape.x, dy: p.y - shape.y })
          event.currentTarget.setPointerCapture(event.pointerId)
        }
      }
      return
    }
    if (tool === 'rect' || tool === 'ellipse' || tool === 'sticky' || tool === 'text') {
      const id = uid()
      const shape: WBShape =
        tool === 'sticky'
          ? { id, type: 'sticky', x: p.x - 100, y: p.y - 65, w: 200, h: 130, color, text: '新的便签' }
          : tool === 'text'
            ? { id, type: 'sticky', x: p.x - 100, y: p.y - 55, w: 200, h: 110, color: '#ffffff', text: '文本' }
            : { id, type: tool, x: p.x - 70, y: p.y - 45, w: 140, h: 90, color, text: '' }
      applyShapes([...shapes, shape])
      setSelectedId(id)
      setTool('select')
      return
    }
    const id = uid()
    if (tool === 'line') {
      applyShapes([...shapes, { id, type: 'line', x: p.x, y: p.y, x2: p.x, y2: p.y, color: '#111827' }])
    } else if (tool === 'pen') {
      applyShapes([...shapes, { id, type: 'path', x: 0, y: 0, color: '#111827', points: [[p.x, p.y]] }])
    }
    setDrawing({ id, type: tool === 'line' ? 'line' : 'path' })
    setSelectedId(id)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag && !drawing) return
    const p = point(event)
    if (drag) {
      const shape = shapes.find((item) => item.id === drag.id)
      if (!shape) return
      setShapes((prev) =>
        prev.map((item) => {
          if (item.id !== drag.id) return item
          const dx = p.x - drag.dx - item.x
          const dy = p.y - drag.dy - item.y
          if (item.type === 'line') {
            return { ...item, x: item.x + dx, y: item.y + dy, x2: (item.x2 ?? item.x) + dx, y2: (item.y2 ?? item.y) + dy }
          }
          if (item.type === 'path') {
            return { ...item, points: (item.points ?? []).map(([x, y]) => [x + dx, y + dy]) }
          }
          return { ...item, x: item.x + dx, y: item.y + dy }
        }),
      )
      return
    }
    if (!drawing) return
    setShapes((prev) =>
      prev.map((item) => {
        if (item.id !== drawing.id) return item
        if (drawing.type === 'line') return { ...item, x2: p.x, y2: p.y }
        const points = item.points ?? []
        const last = points[points.length - 1]
        if (last && Math.hypot(last[0] - p.x, last[1] - p.y) < 3) return item
        return { ...item, points: [...points, [p.x, p.y]] }
      }),
    )
  }

  const onPointerUp = () => {
    setDrag(null)
    setDrawing(null)
  }

  const updateSelected = (patch: Partial<WBShape>) => {
    if (!selectedId) return
    setShapes((prev) => prev.map((item) => (item.id === selectedId ? { ...item, ...patch } : item)))
  }

  const tools: { id: WBTool; label: string; icon: React.ReactNode }[] = [
    { id: 'select', label: '选择 / 移动', icon: <MousePointer2 size={17} /> },
    { id: 'sticky', label: '便签', icon: <StickyNote size={17} /> },
    { id: 'rect', label: '矩形', icon: <Square size={17} /> },
    { id: 'ellipse', label: '椭圆', icon: <Circle size={17} /> },
    { id: 'line', label: '直线', icon: <Minus size={17} /> },
    { id: 'pen', label: '自由绘制', icon: <PenTool size={17} /> },
    { id: 'text', label: '文本', icon: <Type size={17} /> },
  ]

  const exportSvg = () => downloadBlob('tiptap-whiteboard.svg', new Blob([whiteboardToSvg(shapes)], { type: 'image/svg+xml' }))
  const exportPng = async () => {
    const svg = whiteboardToSvg(shapes)
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = WB_W * 2
      canvas.height = WB_H * 2
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#fffdf8'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((png) => {
        if (png) downloadBlob('tiptap-whiteboard.png', png)
        URL.revokeObjectURL(url)
      }, 'image/png')
    }
    image.src = url
  }

  return (
    <div className="wb-overlay" role="dialog" aria-modal="true" aria-label="白板编辑器" onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        onSave(shapes)
        onClose()
      }
    }}>
      <div className="wb-modal">
        <div className="wb-head">
          <div className="wb-title">
            <span className="wb-title-mark">W</span>
            <div>
              <strong>Whiteboard</strong>
              <span>形状 · 便签 · 自由绘制 · 导出</span>
            </div>
          </div>
          <div className="wb-head-actions">
            <button className="wb-ghost" onClick={exportSvg}><Download size={14} /> SVG</button>
            <button className="wb-ghost" onClick={exportPng}><Download size={14} /> PNG</button>
            <button className="wb-ghost" onClick={() => downloadBlob('tiptap-whiteboard.json', new Blob([JSON.stringify(shapes, null, 2)], { type: 'application/json' }))}>JSON</button>
            <button
              className="wb-primary"
              onClick={() => {
                onSave(shapes)
                onClose()
              }}
            >
              <Save size={14} /> 应用并关闭
            </button>
            <button className="wb-icon" aria-label="关闭白板" onClick={() => { onSave(shapes); onClose() }}><X size={18} /></button>
          </div>
        </div>
        <div className="wb-body">
          <div className="wb-tools">
            {tools.map((item) => (
              <button
                key={item.id}
                className={tool === item.id ? 'is-active' : ''}
                title={item.label}
                aria-label={item.label}
                onClick={() => setTool(item.id)}
              >
                {item.icon}
              </button>
            ))}
            <span className="wb-tools-divider" />
            <button title="清除全部" aria-label="清除全部" onClick={() => { setShapes([]); setSelectedId(null) }}><Eraser size={17} /></button>
            <button title="删除所选" aria-label="删除所选" onClick={() => { if (selectedId) { setShapes(shapes.filter((item) => item.id !== selectedId)); setSelectedId(null) } }}><Trash2 size={17} /></button>
          </div>
          <div className="wb-stage">
            <WhiteboardSvg
              shapes={shapes}
              selectedId={selectedId}
              svgRef={svgRef}
              interactive
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
            />
            <div className="wb-hint">{tool === 'select' ? '点击选中，拖拽移动 · Delete 删除' : '在画布上点击或拖拽创建形状'}</div>
          </div>
          <aside className="wb-props">
            <div className="wb-props-title">属性</div>
            {selected ? (
              <>
                <label className="wb-field">
                  <span>填充 / 描边</span>
                  <div className="wb-colors">
                    {whiteboardPalette.map((item) => (
                      <button
                        key={item}
                        className={selected.color === item ? 'is-active' : ''}
                        style={{ background: item }}
                        aria-label={`颜色 ${item}`}
                        onClick={() => updateSelected({ color: item })}
                      />
                    ))}
                    <input type="color" value={selected.color} onChange={(event) => updateSelected({ color: event.target.value })} />
                  </div>
                </label>
                <label className="wb-field">
                  <span>文本</span>
                  <textarea
                    value={selected.text ?? ''}
                    placeholder="输入节点文字…"
                    onChange={(event) => updateSelected({ text: event.target.value })}
                  />
                </label>
                <div className="wb-field-grid">
                  <label>X <input type="number" value={Math.round(selected.x)} onChange={(event) => updateSelected({ x: Number(event.target.value) })} /></label>
                  <label>Y <input type="number" value={Math.round(selected.y)} onChange={(event) => updateSelected({ y: Number(event.target.value) })} /></label>
                  {selected.w ? <label>W <input type="number" value={Math.round(selected.w)} onChange={(event) => updateSelected({ w: Number(event.target.value) })} /></label> : null}
                  {selected.h ? <label>H <input type="number" value={Math.round(selected.h)} onChange={(event) => updateSelected({ h: Number(event.target.value) })} /></label> : null}
                </div>
                <button className="wb-danger" onClick={() => { setShapes(shapes.filter((item) => item.id !== selected.id)); setSelectedId(null) }}>
                  <Trash2 size={14} /> 删除所选节点
                </button>
              </>
            ) : (
              <div className="wb-empty">
                <StickyNote size={26} />
                <p>选择一个节点以编辑文字、颜色和尺寸。</p>
              </div>
            )}
            <div className="wb-props-footer">
              <span>{shapes.length} 个节点</span>
              <span>1000 × 620</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

export function WhiteboardNodeView({ node, updateAttributes }: NodeViewProps) {
  const [open, setOpen] = useState(false)
  const shapes = useMemo(() => parseWhiteboardData(node.attrs.data), [node.attrs.data])

  return (
    <NodeViewWrapper className="whiteboard-node" contentEditable={false} data-type="whiteboard">
      <div className="whiteboard-node__head">
        <span className="node-type-pill">白板 · Whiteboard</span>
        <span className="node-hint">SVG 形状与便签</span>
        <button className="node-head-btn" onClick={() => setOpen(true)}>打开白板</button>
      </div>
      <button className="whiteboard-thumb" onClick={() => setOpen(true)} aria-label="打开白板编辑器">
        <WhiteboardSvg shapes={shapes} />
      </button>
      {open
        ? createPortal(
            <WhiteboardEditor
              initialShapes={shapes}
              onSave={(next) => updateAttributes({ data: JSON.stringify(next) })}
              onClose={() => setOpen(false)}
            />,
            document.body,
          )
        : null}
    </NodeViewWrapper>
  )
}
