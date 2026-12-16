import type { Editor } from '@tiptap/core'

/**
 * Attribute-only transactions on locked nodes must carry this meta flag so the
 * LockedSection transaction filter can tell authoring UI apart from content edits.
 */
export const ALLOW_LOCKED_META = 'allowLockedNodeEdit'

export function setLockedNode(editor: Editor, pos: number, locked: boolean): boolean {
  const node = editor.state.doc.nodeAt(pos)
  if (!node || node.type.name !== 'lockedSection') return false
  const tr = editor.state.tr
    .setNodeMarkup(pos, undefined, { ...node.attrs, locked })
    .setMeta(ALLOW_LOCKED_META, true)
  editor.view.dispatch(tr)
  return true
}

export function removeLockedNode(editor: Editor, pos: number): boolean {
  const node = editor.state.doc.nodeAt(pos)
  if (!node || node.type.name !== 'lockedSection') return false
  const tr = editor.state.tr
    .replaceWith(pos, pos + node.nodeSize, editor.schema.nodes.paragraph.create())
    .setMeta(ALLOW_LOCKED_META, true)
  editor.view.dispatch(tr)
  return true
}
