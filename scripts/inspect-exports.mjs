const packages = [
  '@tiptap/core', '@tiptap/react', '@tiptap/react/menus', '@tiptap/starter-kit', '@tiptap/extensions',
  '@tiptap/extension-list', '@tiptap/extension-list-item', '@tiptap/extension-list-keymap',
  '@tiptap/extension-table', '@tiptap/extension-text-style', '@tiptap/extension-highlight',
  '@tiptap/extension-text-align', '@tiptap/extension-link', '@tiptap/extension-placeholder',
  '@tiptap/extension-code-block-lowlight', '@tiptap/extension-details', '@tiptap/extension-youtube',
  '@tiptap/extension-twitch', '@tiptap/extension-audio', '@tiptap/extension-image',
  '@tiptap/extension-mention', '@tiptap/extension-emoji', '@tiptap/extension-file-handler',
  '@tiptap/extension-mathematics', '@tiptap/extension-find-and-replace', '@tiptap/extension-table-of-contents',
  '@tiptap/extension-drag-handle-react', '@tiptap/extension-unique-id', '@tiptap/extension-character-count',
  '@tiptap/extension-subscript', '@tiptap/extension-superscript', '@tiptap/extension-ruby-text',
  '@tiptap/extension-node-range', '@tiptap/extension-invisible-characters', '@tiptap/extension-bold',
  '@tiptap/extension-italic', '@tiptap/extension-underline', '@tiptap/extension-strike', '@tiptap/extension-code',
  '@tiptap/extension-heading', '@tiptap/extension-paragraph', '@tiptap/extension-document',
]
for (const pkg of packages) {
  try {
    const mod = await import(pkg)
    console.log(`${pkg}: ${Object.keys(mod).sort().join(', ')}`)
  } catch (error) {
    console.log(`${pkg}: ERROR ${error.code ?? ''} ${error.message}`)
  }
}
