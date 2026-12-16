import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { EditorState, Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'

export interface CollabPeer {
  name: string
  color: string
  progress: number
}

const collabCaretKey = new PluginKey('atlasCollabCaret')

function buildDecorations(doc: ProseMirrorNode, peers: CollabPeer[]): DecorationSet {
  const max = Math.max(1, doc.content.size - 1)
  const decorations = peers.map((peer) => {
    const pos = Math.max(1, Math.min(max, Math.floor(doc.content.size * peer.progress) || 1))
    const element = document.createElement('span')
    element.className = 'collab-caret'
    element.setAttribute('data-collab-name', peer.name)
    element.style.setProperty('--peer-color', peer.color)
    element.contentEditable = 'false'
    const flag = document.createElement('span')
    flag.className = 'collab-caret__flag'
    flag.textContent = peer.name
    element.appendChild(flag)
    return Decoration.widget(pos, element, { side: 1, key: `peer-${peer.name}` })
  })
  return DecorationSet.create(doc, decorations)
}

/**
 * Local collaboration substitute: displays live peer carets and labels moving
 * through the document without a backend, account or network connection.
 */
export const CollabCaret = Extension.create<Record<string, never>, { peers: CollabPeer[] }>({
  name: 'atlasCollabCaret',

  addStorage() {
    return {
      peers: [
        { name: '林墨 · 设计', color: '#d97706', progress: 0.18 },
        { name: '陈曦 · 前端', color: '#2563eb', progress: 0.52 },
        { name: '周屿 · 内容', color: '#059669', progress: 0.79 },
      ],
    }
  },

  addProseMirrorPlugins() {
    const extension = this
    return [
      new Plugin({
        key: collabCaretKey,
        state: {
          init(_config, state: EditorState) {
            return buildDecorations(state.doc, extension.storage.peers)
          },
          apply(transaction: Transaction, _previous, _oldState, newState: EditorState) {
            if (transaction.docChanged || transaction.getMeta('atlasCollabCaretUpdate')) {
              return buildDecorations(newState.doc, extension.storage.peers)
            }
            return _previous
          },
        },
        props: {
          decorations(state: EditorState) {
            return collabCaretKey.getState(state)
          },
        },
      }),
    ]
  },
})
