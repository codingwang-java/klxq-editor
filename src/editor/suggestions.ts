import type { SuggestionKeyDownProps, SuggestionProps } from '@tiptap/suggestion'

type PopupItem = {
  id?: string
  label?: string
  emoji?: string
  name?: string
  shortcodes?: string[]
  tags?: string[]
}

type PopupKind = 'mention' | 'emoji'

export const mentionPeople = [
  { id: 'lin-mo', label: '林墨', role: '产品设计' },
  { id: 'chen-xi', label: '陈曦', role: '前端工程' },
  { id: 'zhou-yu', label: '周屿', role: '内容策略' },
  { id: 'su-he', label: '苏禾', role: '文档工程' },
  { id: 'tang-ning', label: '唐宁', role: '质量保障' },
]

/**
 * Dependency-free suggestion popup rendered with plain DOM. It is shared by the
 * Mention and Emoji extensions so both trigger menus work without tippy.js.
 */
export function createSuggestionPopup(kind: PopupKind) {
  return () => {
    let popup: HTMLDivElement | null = null
    let props: SuggestionProps<PopupItem> | null = null
    let selected = 0

    const items = () => (props?.items ?? []) as PopupItem[]

    const choose = (item: PopupItem | undefined) => {
      if (!item || !props) return
      props.command(item)
    }

    const render = () => {
      if (!popup || !props) return
      const list = items()
      selected = Math.min(selected, Math.max(list.length - 1, 0))
      popup.replaceChildren()

      const header = document.createElement('div')
      header.className = 'suggestion-heading'
      header.textContent = kind === 'mention' ? '提及成员' : '插入 Emoji'
      popup.appendChild(header)

      if (!list.length) {
        const empty = document.createElement('div')
        empty.className = 'suggestion-empty'
        empty.textContent = kind === 'mention' ? '没有匹配的成员' : '没有匹配的表情'
        popup.appendChild(empty)
      }

      const buttons: HTMLButtonElement[] = []
      list.forEach((item, index) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = `suggestion-item ${index === selected ? 'is-selected' : ''}`
        button.tabIndex = -1

        const mark = document.createElement('span')
        mark.className = kind === 'mention' ? 'suggestion-avatar' : 'suggestion-emoji'
        mark.textContent = kind === 'mention' ? (item.label ?? '?').slice(0, 1) : (item.emoji ?? '✨')

        const copy = document.createElement('span')
        copy.className = 'suggestion-copy'
        const name = document.createElement('strong')
        name.textContent = kind === 'mention' ? (item.label ?? item.id ?? '') : `:${item.shortcodes?.[0] ?? item.name ?? ''}:`
        const detail = document.createElement('small')
        detail.textContent = kind === 'mention' ? (item.id ?? '') : (item.name ?? '')
        copy.append(name, detail)
        button.append(mark, copy)
        button.addEventListener('mousedown', (event) => {
          event.preventDefault()
          choose(item)
        })
        popup?.appendChild(button)
        buttons.push(button)
      })

      const footer = document.createElement('div')
      footer.className = 'suggestion-footer'
      footer.textContent = '↑↓ 选择 · Enter 插入 · Esc 关闭'
      popup.appendChild(footer)
      buttons[selected]?.scrollIntoView({ block: 'nearest' })
    }

    const place = () => {
      if (!popup || !props) return
      const rect = props.clientRect?.()
      if (!rect) return
      const width = 272
      popup.style.left = `${Math.min(rect.left, window.innerWidth - width - 12)}px`
      popup.style.top = `${Math.min(rect.bottom + 8, window.innerHeight - 280)}px`
    }

    const move = (delta: number) => {
      const list = items()
      if (!list.length) return
      selected = (selected + delta + list.length) % list.length
      render()
    }

    return {
      onStart(nextProps: SuggestionProps<PopupItem>) {
        props = nextProps
        selected = 0
        popup = document.createElement('div')
        popup.className = 'suggestion-popup'
        popup.setAttribute('role', 'listbox')
        document.body.appendChild(popup)
        render()
        place()
      },
      onUpdate(nextProps: SuggestionProps<PopupItem>) {
        props = nextProps
        selected = 0
        render()
        place()
      },
      onKeyDown({ event }: SuggestionKeyDownProps) {
        if (event.key === 'ArrowDown') {
          move(1)
          return true
        }
        if (event.key === 'ArrowUp') {
          move(-1)
          return true
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          choose(items()[selected])
          return true
        }
        if (event.key === 'Escape') {
          popup?.remove()
          popup = null
          return true
        }
        return false
      },
      onExit() {
        popup?.remove()
        popup = null
        props = null
      },
    }
  }
}
