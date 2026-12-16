# Tiptap Extension API Notes

Verified against the packages actually installed in `node_modules/@tiptap/*` (v3.35.2) by reading each package's `dist/index.d.ts` and `dist/index.js` and by dynamic-importing the runtime. Everything below is what those packages export at runtime, not what older docs say.

> **Install note:** at the time of this report `package.json` is still the `npm init` default and lists none of these dependencies, even though the `node_modules/@tiptap/*` tree is installed. Declare the packages you import in `package.json` (or they will disappear on a clean install). All `@tiptap/*` packages resolved to the same version, **3.35.2**.

Companion versions installed: `react`/`react-dom` 19.3.1, `katex` 0.19.1, `lowlight` 3.3.0, `highlight.js` 11.13.0, `marked` 17.0.6, `@floating-ui/dom` 1.8.0, `@tiptap/suggestion` 3.35.2, `emoji-regex`, `emojibase-data` 17.0.0, `is-emoji-supported`, `re2js` 2.11.0, `uuid` 14.0.3, `@tiptap/y-tiptap` 3.3.2.

---

## 1. StarterKit

```ts
import StarterKit from '@tiptap/starter-kit'
// or: import { StarterKit } from '@tiptap/starter-kit'
```

`StarterKit.configure(options)` — every key below accepts that extension's option object or `false` to remove it. `document` and `text` only accept `false`.

| Option key | Notes |
|---|---|
| `blockquote`, `bold`, `code`, `italic`, `strike`, `heading`, `paragraph`, `horizontalRule`, `hardBreak` | Included by default |
| `bulletList`, `orderedList`, `listItem`, `listKeymap` | Included by default — **do not also add ListKit** unless you disable these here |
| `codeBlock` | Included by default — set `false` when using `CodeBlockLowlight` |
| `link`, `underline` | Included by default in v3 |
| `dropcursor`, `gapcursor` | Included by default (no need to add from `@tiptap/extensions`) |
| `trailingNode` | Included by default |
| `undoRedo` | Included by default; set `false` when using collaboration |
| `document`, `text` | `false` only |

StarterKit does **not** include Placeholder, Focus, CharacterCount, any table, Details, TextStyle, TaskList/TaskItem, or any media node. Sub-extensions are imported from their own packages, not from `@tiptap/starter-kit`.

---

## 2. `@tiptap/extensions`

```ts
import {
  Placeholder,
  UndoRedo,
  CharacterCount,
  Dropcursor,
  Gapcursor,
  TrailingNode,
  Focus,
  Selection,
} from '@tiptap/extensions'
```

There is **no `GapCursor`** export — the name is `Gapcursor`. Subpath entry points exist (`@tiptap/extensions/character-count`, `/drop-cursor`, `/focus`, `/gap-cursor`, `/undo-redo`, `/placeholder`, `/selection`, `/trailing-node`), but the root import is sufficient.

| Export | `configure()` options (defaults) | Commands / storage |
|---|---|---|
| `Placeholder` | `emptyEditorClass` (`'is-editor-empty'`), `emptyNodeClass` (`'is-empty'`; string or `({editor,node,pos,hasAnchor}) => string`), `dataAttribute` (`'placeholder'`), `placeholder` (`'Write something …'`; string or function of `{editor,node,pos,hasAnchor}`), `showOnlyWhenEditable` (`true`), `showOnlyCurrent` (`true`), `includeChildren` (`false`) | — |
| `UndoRedo` | `depth` (`100`), `newGroupDelay` (`500`) | `undo()`, `redo()`; incompatible with `@tiptap/extension-collaboration` |
| `CharacterCount` | `limit` (`null`), `mode` (`'textSize'` \| `'nodeSize'`), `autoTrim` (`true`), `textCounter(text)`, `wordCounter(text)` | `editor.storage.characterCount.characters({ node?, mode? })`, `.words({ node? })` |
| `Dropcursor` | `color` (`'currentColor'` or `false`), `width` (`1`), `class` | — |
| `Gapcursor` | none | — |
| `TrailingNode` | `node` (string), `notAfter` (string \| string[], default `['paragraph']`) | — |
| `Focus` | `className` (`'has-focus'`), `mode` (`'all'` \| `'deepest'` \| `'shallowest'`) | — |
| `Selection` | `className` (`'selection'`) | — |

There is **no `CharCount` export** in any installed `@tiptap` package. Use `CharacterCount`.

Legacy shim packages still exist and re-export the same names/default: `@tiptap/extension-placeholder`, `@tiptap/extension-dropcursor`, `@tiptap/extension-gapcursor`, `@tiptap/extension-character-count`. Prefer `@tiptap/extensions`.

---

## 3. TextStyleKit, Color, FontFamily, FontSize, LineHeight, BackgroundColor

All from **`@tiptap/extension-text-style`**:

```ts
import {
  TextStyleKit,
  TextStyle,
  Color,
  FontFamily,
  FontSize,
  LineHeight,
  BackgroundColor,
} from '@tiptap/extension-text-style'
```

Subpath imports are also available: `@tiptap/extension-text-style/color`, `/font-family`, `/font-size`, `/line-height`, `/background-color`, `/text-style`, `/text-style-kit`.

| Export | Options (defaults) | Commands |
|---|---|---|
| `TextStyleKit` | `textStyle`, `color`, `fontFamily`, `fontSize`, `lineHeight`, `backgroundColor` — each `Partial<XOptions> \| false` | — |
| `TextStyle` | `HTMLAttributes`, `mergeNestedSpanStyles` (`true`) | `removeEmptyTextStyle()`, `toggleTextStyle(attributes?)` |
| `Color` | `types`: `string[]` (`['textStyle']`) | `setColor(color)`, `unsetColor()` |
| `BackgroundColor` | `types` (`['textStyle']`) | `setBackgroundColor(bg)`, `unsetBackgroundColor()` |
| `FontFamily` | `types` (`['textStyle']`) | `setFontFamily(fontFamily)`, `unsetFontFamily()` |
| `FontSize` | `types` (`['textStyle']`) | `setFontSize(fontSize)`, `unsetFontSize()` |
| `LineHeight` | `types` (`['textStyle']`) | `setLineHeight(lineHeight)`, `unsetLineHeight()` |

Example:

```ts
import { TextStyleKit } from '@tiptap/extension-text-style'

const editor = new Editor({
  extensions: [
    StarterKit,
    TextStyleKit.configure({
      // every child is enabled by default; pass an object (or false to disable)
      color: { types: ['textStyle', 'heading'] },
    }),
  ],
})
```

`types` is the list of node/mark type names to which the attribute is added; the default extends the `textStyle` mark only, so `textStyle` must stay enabled.

---

## 4. Details

```ts
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details'
```

**Yes — `DetailsContent` and `DetailsSummary` are exported by `@tiptap/extension-details` itself** (the same package as `Details`).

| Export | Options | Commands |
|---|---|---|
| `Details` | `persist` (`false`), `openClassName` (`'is-open'`), `openWithoutDelay` (`false`), `HTMLAttributes`, `renderToggleButton({ element, isOpen, node }) => void` | `setDetails()`, `unsetDetails()` |
| `DetailsContent` | `HTMLAttributes` | — |
| `DetailsSummary` | `HTMLAttributes` | — |

`persist` stores open/closed state in the document; with the default `false`, state is UI-local. Rebuild the editor with the same content and you get default open state again.

---

## 5. Lists and tables

```ts
import {
  ListKit,
  BulletList,
  OrderedList,
  ListItem,
  ListKeymap,
  TaskList,
  TaskItem,
} from '@tiptap/extension-list'

import {
  TableKit,
  Table,
  TableRow,
  TableCell,
  TableHeader,
} from '@tiptap/extension-table'
```

Subpaths exist (`@tiptap/extension-list/kit`, `/bullet-list`, `/ordered-list`, `/item`, `/keymap`, `/task-list`, `/task-item`; `@tiptap/extension-table/kit`, `/table`, `/row`, `/cell`, `/header`), but the root imports are enough.

| Export | Options (defaults) |
|---|---|
| `ListKit` | `bulletList`, `orderedList`, `listItem`, `listKeymap`, `taskList`, `taskItem` — each `Partial<XOptions> \| false`. Adds all six. |
| `BulletList` / `OrderedList` | `itemTypeName`, `HTMLAttributes`, `keepMarks`, `keepAttributes` |
| `ListItem` | `HTMLAttributes`, `bulletListTypeName`, `orderedListTypeName` |
| `ListKeymap` | `listTypes`: `Array<{ itemName, wrapperNames }>` |
| `TaskList` | `itemTypeName`, `HTMLAttributes` |
| `TaskItem` | `nested` (`false`), `HTMLAttributes`, `taskListTypeName`, `onReadOnlyChecked(node, checked)`, `a11y?: { checkboxLabel?(node, checked) }` |
| `TableKit` | `table`, `tableRow`, `tableCell`, `tableHeader` — each `Partial<XOptions> \| false`. Adds all four. |
| `Table` | `resizable` (`false`), `renderWrapper` (`false`), `handleWidth` (`5`), `cellMinWidth` (`25`), `lastColumnResizable` (`true`), `allowTableNodeSelection` (`false`), `HTMLAttributes`, `View` (internal table view class) |
| `TableCell` / `TableHeader` / `TableRow` | `HTMLAttributes` |

List commands: `toggleBulletList()`, `toggleOrderedList()`, `toggleTaskList()`.

Table commands: `insertTable({ rows?, cols?, withHeaderRow? })`, `addColumnBefore/After`, `deleteColumn`, `addRowBefore/After`, `deleteRow`, `deleteTable`, `mergeCells`, `splitCell`, `mergeOrSplit`, `toggleHeaderColumn/Row/Cell`, `setCellAttribute(name, value)`, `goToNextCell`, `goToPreviousCell`, `fixTables`, `setCellSelection({ anchorCell, headCell? })`.

Pitfall: `StarterKit` already installs `BulletList`, `OrderedList`, `ListItem`, `ListKeymap`. Adding `ListKit` alongside `StarterKit` produces duplicate-extension warnings and conflicts. Either don't add `ListKit`, or configure `StarterKit.configure({ bulletList: false, orderedList: false, listItem: false, listKeymap: false })`. `TaskList`/`TaskItem` are safe to add without `ListKit`.

---

## 6. `@tiptap/extension-table-of-contents`

```ts
import {
  TableOfContents,
  getHierarchicalIndexes,
  getLinearIndexes,
  generateTocIds,
} from '@tiptap/extension-table-of-contents'
```

Only the package root is exported (`TableOfContentsPlugin`, `getHeadlineLevel`, `getLastHeadingOnLevel`, `debounce` are also named exports).

`TableOfContents.configure(options)`:

| Option | Type | Default |
|---|---|---|
| `getId` | `(textContent) => string` | `() => v4()` (uuid) |
| `onUpdate` | `(data, isCreate?) => void` | noop |
| `getLevel` | `(headline: { node, pos }, previousItems) => number` | `getHeadlineLevel` |
| `getIndex` | `(headline, previousItems, currentLevel?) => number` | `getLinearIndexes` (pass `getHierarchicalIndexes` for `1.1.1` numbering) |
| `scrollParent` | `() => HTMLElement \| Window` or element/window | `() => window` |
| `anchorTypes` | `string[]` | `['heading']` |

The extension is **not** part of `TableKit`.

```ts
const toc = TableOfContents.configure({
  getIndex: getHierarchicalIndexes,
  anchorTypes: ['heading'],
  onUpdate: (content) => setTocItems(content),
})

const editor = new Editor({ extensions: [StarterKit, toc] })
editor.commands.updateTableOfContents()
editor.storage.tableOfContents.content // item[] 
```

Each item has `{ id, level, itemIndex, originalLevel, textContent, pos, node, editor, dom, isActive, isScrolledOver }`.

Unique IDs are auto-generated (`getId`), so the TOC works without the UniqueID extension. For server-side rendering, `generateTocIds(doc: JSONContent, extensions, 'tableOfContents'?)` returns a JSON document with `id` and `data-toc-id` added to anchor nodes; it throws if the TOC extension is not in `extensions`.

---

## 7. Mathematics

```ts
import { Mathematics, InlineMath, BlockMath } from '@tiptap/extension-mathematics'
```

Only the package root is exported. The package's own JSDoc example mentions `@tiptap/extension-mathematics/utils`; that subpath does **not** exist in the installed package — import `migrateMathStrings` from the root.

| Export | Options (defaults) |
|---|---|
| `Mathematics` | `inlineOptions` (`Omit<InlineMathOptions,'katexOptions'>`), `blockOptions` (`Omit<BlockMathOptions,'katexOptions'>`), `katexOptions` (`KatexOptions` passed to both) |
| `InlineMath` | `katexOptions`, `onClick(node, pos)` |
| `BlockMath` | `katexOptions`, `onClick(node, pos)` |

Commands: `insertInlineMath({ latex, pos? })`, `deleteInlineMath({ pos? })`, `updateInlineMath({ latex?, pos? })`, and the same three for `BlockMath`. Helpers: `migrateMathStrings(editor, regex?)`, `createMathMigrateTransaction(editor, tr, regex?)`, `mathMigrationRegex`.

Peer requirements: **`katex`** (declared `^0.16.4 || ^0.17.0 || ^0.18.0`; 0.19.1 is what is installed). Import its stylesheet yourself; there is no automatic CSS injection:

```ts
import 'katex/dist/katex.min.css'
```

---

## 8. Emoji, Mention, Image, YouTube, Twitch, Audio

```ts
import { Emoji, emojis, gitHubEmojis, gitHubCustomEmojis } from '@tiptap/extension-emoji'
import { Mention } from '@tiptap/extension-mention'
import { Image } from '@tiptap/extension-image'
import { Youtube } from '@tiptap/extension-youtube'
import { Twitch } from '@tiptap/extension-twitch'
import { Audio } from '@tiptap/extension-audio'
```

| Export | `configure()` options (defaults) | Notes / commands |
|---|---|---|
| `Emoji` | `emojis`: `EmojiItem[]` (built-in `emojis` array), `enableEmoticons` (`false`), `forceFallbackImages` (`false`), `HTMLAttributes`, `suggestion`: `Omit<SuggestionOptions,'editor'>` (default trigger char `:`), | `setEmoji(shortcode)`. Emoji data comes bundled from `emojibase-data`; no external data package/import needed. `EmojiItem` = `{ name, emoji?, shortcodes, tags, group?, emoticons?, version?, fallbackImage?, ... }`. Use `gitHubEmojis` (built-in + GitHub custom) for the full GitHub set. Peer: `@tiptap/suggestion`. |
| `Mention` | `HTMLAttributes`, `deleteTriggerWithBackspace` (`false`), `suggestion`: `Omit<SuggestionOptions,'editor'>` (`{}`), `suggestions`: array of suggestion options (`[]`), `renderText({ options, node, suggestion })`, `renderHTML({ options, node, suggestion })` | No mention-specific commands; insertion is driven through the Suggestion plugin. When `suggestions` is empty, `suggestion` is used; if neither configures a trigger, the default suggestion char is `@`. `renderLabel` exists but is deprecated. Peer: `@tiptap/suggestion`. |
| `Image` | `inline` (`false`), `allowBase64` (`false`), `HTMLAttributes`, `resize` (`false` or `{ enabled, directions?, minWidth?, minHeight?, alwaysPreserveAspectRatio? }`) | `setImage({ src, alt?, title?, width?, height? })` |
| `Youtube` | `addPasteHandler`, `allowFullscreen`, `autoplay`, `controls`, `disableKBcontrols`, `enableIFrameApi`, `loop`, `modestBranding`, `nocookie`, `origin`, `endTime`, `startAt`, `interfaceLanguage`, `ivLoadPolicy`, `ccLanguage`, `ccLoadPolicy`, `progressBarColor`, `playlist`, `rel` (`1`), `height` (`480`), `width` (`640`), `HTMLAttributes`, `inline` | Export name is `Youtube` (lowercase "o"), not `YouTube`. `setYoutubeVideo({ src, width?, height?, start? })`. |
| `Twitch` | `addPasteHandler` (`true`), `allowFullscreen` (`true`), `autoplay`, `muted`, `time`, `parent` (default `'localhost'`), `height` (`480`), `width` (`640`), `HTMLAttributes`, `inline` (`false`) | `setTwitchVideo({ src, width?, height?, autoplay?, muted?, time? })`. Twitch's embed `parent` must match the embedding host in production. |
| `Audio` | `addPasteHandler`, `autoplay`, `controls`, `loop`, `muted`, `preload` (`'metadata'`; `'auto'` \| `'metadata'` \| `'none'` \| `null`), `controlslist`, `crossorigin` (`''` \| `'anonymous'` \| `'use-credentials'`), `disableRemotePlayback`, `allowBase64`, `HTMLAttributes`, `inline` | `setAudio({ src, controls?, autoplay?, loop?, muted?, preload?, controlslist?, crossorigin?, disableremoteplayback?, HTMLAttributes? })` |

---

## 9. FileHandler, DragHandle, BubbleMenu, FloatingMenu

### FileHandler

```ts
import { FileHandler } from '@tiptap/extension-file-handler'
```

| Option | Type | Default |
|---|---|---|
| `allowedMimeTypes` | `string[]` | — |
| `onPaste` | `(editor, files: File[], pasteContent?: string) => void` | — |
| `onDrop` | `(editor, files: File[], pos: number) => void` | — |
| `consumePasteEvent` | `boolean` | `false` |

No commands: it only reacts to pasted/dropped files, so upload + insert logic belongs in your callbacks.

### DragHandle

**React (recommended for React apps):**

```tsx
import { DragHandle } from '@tiptap/extension-drag-handle-react'

<DragHandle editor={editor} nested onNodeChange={({ node }) => {}}>
  <span>⋮⋮</span>
</DragHandle>
```

`DragHandle` here is a React portal component (not an extension); it creates the handle plugin itself. Props: `editor`, `className`, `children`, `nested?: boolean | NestedOptions`, `onNodeChange({ node, editor, pos })`, plus the plugin props minus `element` and `nestedOptions`. **Do not also add the `DragHandle` extension from `@tiptap/extension-drag-handle`.**

**Vanilla / non-React:**

```ts
import { DragHandle } from '@tiptap/extension-drag-handle'
```

Options: `render(): HTMLElement` (**required** — returns the handle element), `computePositionConfig`, `getReferencedVirtualElement`, `locked`, `onNodeChange({ node, editor })`, `onElementDragStart(event)`, `onElementDragEnd(event)`, `nested?: boolean | { rules?: { id, evaluate(ctx) => number }[], defaultRules?, allowedContainers?, edgeDetection?: 'left' | 'right' | 'both' | 'none' | Partial<{ edges, threshold, strength }> }`.

Both variants need `@floating-ui/dom` (installed); the non-React extension also depends on `@tiptap/extension-collaboration`, `@tiptap/extension-node-range`, `@tiptap/y-tiptap` (installed).

### BubbleMenu / FloatingMenu

**React components live in the `@tiptap/react/menus` subpath — they are not exported from `@tiptap/react`:**

```tsx
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus'

<BubbleMenu editor={editor}>
  {/* toolbar */}
</BubbleMenu>
```

The components render their own DOM element and position it with Floating UI. Props are the plugin props from the extension package minus `element`, plus normal `<div>` HTML attributes. `FloatingMenu` requires `editor` (which may be `null`).

Plugin props (from `@tiptap/extension-bubble-menu`): `editor`, `pluginKey` (`PluginKey | string`, default `'bubbleMenu'`), `updateDelay` (`250`), `resizeDelay` (`60`), `shouldShow?: ({ editor, element, view, state, oldState, from, to }) => boolean`, `appendTo?: HTMLElement | (() => HTMLElement)`, `getReferencedVirtualElement?: () => VirtualElement | null`, `options?: { strategy?, placement?, offset?, flip?, shift?, arrow?, size?, autoPlacement?, hide?, inline?, onShow?, onHide?, onUpdate?, onDestroy?, scrollTarget? }`.

**Vanilla extensions** (need an existing DOM element):

```ts
import { BubbleMenu } from '@tiptap/extension-bubble-menu'
import { FloatingMenu } from '@tiptap/extension-floating-menu'

BubbleMenu.configure({ element: document.querySelector('.bubble-menu')! })
```

Exports: `BubbleMenu` (extension + default), `BubbleMenuPlugin`, `BubbleMenuView`; `FloatingMenu` (extension + default), `FloatingMenuPlugin`, `FloatingMenuView`, `FloatingMenuPluginProps`, `FloatingMenuOptions`. Both depend on `@floating-ui/dom`. Note two different types share the name `BubbleMenu`: the React component (`@tiptap/react/menus`) and the extension (`@tiptap/extension-bubble-menu`).

---

## 10. CodeBlockLowlight, InvisibleCharacters, UniqueID, FindAndReplace, NodeRange

### CodeBlockLowlight

```ts
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { createLowlight, common } from 'lowlight'

CodeBlockLowlight.configure({ lowlight: createLowlight(common) })
```

Options extend `CodeBlockOptions` plus the **required** `lowlight` instance. Peers: `lowlight ^2 || ^3`, `highlight.js ^11`, `@tiptap/extension-code-block`. Disable `StarterKit`'s `codeBlock` when adding it. Only grammars registered with the `createLowlight(...)` grammar map are highlighted; use `common` or import extra grammars from `highlight.js/lib/languages/*`.

### InvisibleCharacters

```ts
import {
  InvisibleCharacters,
  SpaceCharacter,
  ParagraphNode,
  HardBreakNode,
} from '@tiptap/extension-invisible-characters'
```

Options: `visible` (`true`), `builders` (`Array<InvisibleCharacter | InvisibleNode>`, default `[new SpaceCharacter(), new ParagraphNode(), new HardBreakNode()]`), `injectCSS` (`true`), `injectNonce`. Commands: `showInvisibleCharacters(show?)`, `hideInvisibleCharacters()`, `toggleInvisibleCharacters()`. Storage: `editor.storage.invisibleCharacters.visibility()`.

### UniqueID

```ts
import { UniqueID, generateUniqueIds } from '@tiptap/extension-unique-id'
```

Options: `attributeName` (`'id'`), `types` (`string[] | 'all'`, default `[]`), `generateID({ node, pos })` (uuid v4 by default), `filterTransaction` (`((tr) => boolean) | null`, default `null`), `updateDocument` (`true`).

Usage: set `types: ['heading', 'paragraph', 'blockquote', ...]` to scope which nodes get IDs; an empty `types` means it does nothing. In HTML the attribute is serialized/parsed as `data-${attributeName}` (default `data-id`). The docs comment references `addUniqueIds`, which does **not** exist; the exported helper for server-side JSON is `generateUniqueIds(doc: JSONContent, extensions): JSONContent`.

### FindAndReplace

```ts
import { FindAndReplace } from '@tiptap/extension-find-and-replace'
```

Options: `searchTerm` (`''`), `replaceTerm` (`''`), `caseSensitive` (`false`), `useRegex` (`false`), `wholeWord` (`false`), `continuesNode(node) => boolean` (default `() => false`), `searchDebounceMs` (`250`), `injectCSS` (`true`), `injectNonce`.

Commands: `setSearchTerm`, `setReplaceTerm`, `setCaseSensitive`, `setUseRegex`, `setWholeWord`, `replace()`, `replaceAll()`, `goToNextResult()`, `goToPreviousResult()`, `clearSearch()`. Storage: `editor.storage.findAndReplace` (`searchTerm`, `replaceTerm`, `caseSensitive`, `useRegex`, `wholeWord`, `results`, `currentIndex`).

Regex mode uses `re2js` (dependency) — safe against catastrophic backtracking, but no lookarounds or backreferences.

### NodeRange

```ts
import { NodeRange } from '@tiptap/extension-node-range'
```

Options: `depth` (`number | undefined`), `key` (`'Shift' | 'Control' | 'Alt' | 'Meta' | 'Mod' | null | undefined`). Adds no commands; provides `NodeRangeSelection` and the cross-node selection behavior used by DragHandle.

---

## 11. `@tiptap/markdown`

```ts
import { Markdown, MarkdownManager } from '@tiptap/markdown'
```

There is **no default export**; always use named imports. The extension does not export subpaths beyond the root.

`Markdown.configure(options)` — `MarkdownExtensionOptions`:

| Option | Type | Default |
|---|---|---|
| `indentation` | `{ style?: 'space' \| 'tab', size?: number }` | space, 2 |
| `marked` | `typeof marked` | bundled marked |
| `markedOptions` | `Parameters<typeof marked.setOptions>[0]` | marked defaults |

Usage:

```ts
const editor = new Editor({
  extensions: [StarterKit, Markdown],
  content: '# Hello **world**',
  contentType: 'markdown',
})

editor.getMarkdown()
editor.commands.setContent('# New', { contentType: 'markdown' })
editor.commands.insertContent('*more*', { contentType: 'markdown' })
```

The extension augments `@tiptap/core` types: `editor.getMarkdown(): string`, `editor.markdown?: MarkdownManager`, and `contentType?: 'json' | 'html' | 'markdown'` on editor options, `setContent`, `insertContent`, `insertContentAt` (default `'json'`). The Markdown extension must be registered and the initial `content` must be a string when `contentType: 'markdown'`; otherwise it throws an explicit `[tiptap][markdown]` error at creation.

`new MarkdownManager({ extensions, marked?, markedOptions?, indentation? })` can convert without an editor: `.parse(markdown) => JSONContent`, `.serialize(doc) => string`, `.instance`, `.hasMarked()`. Pass the same extension list you use in the editor so custom nodes/marks serialize. `marked` is bundled as a dependency (`^17.0.1`).

---

## 12. React APIs

```tsx
import {
  useEditor,
  EditorContent,
  EditorProvider,
  useCurrentEditor,
  useEditorState,
  useTiptap,
  ReactNodeViewRenderer,
  NodeViewWrapper,
  NodeViewContent,
} from '@tiptap/react'
import type { ReactNodeViewProps } from '@tiptap/react'
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus'
```

| API | Signature / behavior |
|---|---|
| `useEditor(options, deps?)` | Returns `Editor`, or `Editor \| null` when `immediatelyRender: false` is passed. `UseEditorOptions = Partial<EditorOptions> & { immediatelyRender?: boolean (default true), shouldRerenderOnTransaction?: boolean (default false) }`. |
| `useEditorState({ editor, selector, equalityFn? })` | Subscribes to editor state; `selector` receives `{ editor, transactionNumber }` and its return value drives re-render. Returns `T \| null` when `editor` is `null`. With the v3 default `shouldRerenderOnTransaction: false`, use this for toolbar active-state/dirty-state UI. |
| `useCurrentEditor()` | `{ editor: Editor \| null }` from the nearest `EditorProvider`. |
| `EditorContent` | `EditorContent({ editor, ... })` renders the ProseMirror view. `PureEditorContent` is the un-context version. |
| `EditorProvider` | `EditorProvider({ children, slotBefore, slotAfter, editorContainerProps, ...UseEditorOptions })`. |
| `useTiptap()` | `{ editor }` from the compound `Tiptap` component. |
| `ReactNodeViewRenderer(component, options?)` | Returns a `NodeViewRenderer` for `addNodeView()`. Options include `as`, `className`, `attrs` (record or `({ node, HTMLAttributes }) => record`), `update` callback; `selectedOnTextSelection` is deprecated. React props passed to the component extend `NodeViewProps` with `ref` and `selectionInside`. |
| `NodeViewWrapper` | `React.FC<{ as?: ElementType } & div props>` — outer wrapper in a node view. |
| `NodeViewContent` | `<NodeViewContent as="div" />` (generic; default `'div'`) — placeholder where the node's editable content renders. |
| `ReactRenderer` | `new ReactRenderer(component, { editor, props?, as?, className? })` with `render()`, `updateProps()`, `destroy()`, `updateAttributes()`. |
| `Tiptap` | Compound component (`TiptapWrapper` + `Tiptap.Content`), an alternative to `EditorContent` + hooks. |

Node view example:

```tsx
function CalloutView({ node }: ReactNodeViewProps) {
  return (
    <NodeViewWrapper className="callout" data-type="callout">
      <NodeViewContent className="content" />
    </NodeViewWrapper>
  )
}

const Callout = Node.create({
  name: 'callout',
  // ...
  addNodeView() {
    return ReactNodeViewRenderer(CalloutView)
  },
})
```

Toolbar state example:

```tsx
function isBold(editor: Editor | null) {
  return useEditorState({
    editor,
    selector: ({ editor }) => editor?.isActive('bold') ?? false,
  })
}
```

Menu usage:

```tsx
<BubbleMenu editor={editor}>{/* ... */}</BubbleMenu>
<FloatingMenu editor={editor}>{/* ... */}</FloatingMenu>
```

React peers: `react`, `react-dom`, and `@types/react`/`@types/react-dom` at `^17 || ^18 || ^19`; installed 19.3.1. `@tiptap/react` depends on `@tiptap/core` and `@tiptap/pm` 3.35.2.

---

## 13. Peer requirements & pitfalls checklist

**Peer/native dependencies**

- **KaTeX**: `katex` peer (`^0.16.4 || ^0.17.0 || ^0.18.0` declared; 0.19.1 installed) + `import 'katex/dist/katex.min.css'` in the app entry (CSS is not bundled/injected).
- **Lowlight/highlight.js**: `CodeBlockLowlight.configure({ lowlight: createLowlight(common) })`; `lowlight@^2 || ^3` and `highlight.js@^11` are peers. Only the grammars you register are highlighted.
- **Emoji data**: bundled via `emojibase-data` and `emoji-regex`; import `gitHubEmojis` for the extended set. No external emoji-data package import is needed; `forceFallbackImages` is only for platforms without native emoji.
- **Suggestion**: `@tiptap/suggestion` (installed) is a peer of `@tiptap/extension-emoji` and `@tiptap/extension-mention`; it is not re-exported by them.
- **Floating UI**: `@floating-ui/dom` is required by BubbleMenu, FloatingMenu, and DragHandle (installed).
- **TOC / UniqueID**: both use `uuid` (installed).
- **Markdown**: uses `marked` (bundled dependency).
- **FindAndReplace**: uses `re2js` (bundled dependency, RE2 syntax).
- **YouTube/Twitch/Audio/Image/Details**: no extra packages; Twitch embeds need the correct `parent` host.

**Pitfalls**

1. Casing matters: `Gapcursor`, `Dropcursor`, `Youtube`, `Twitch`, `Audio`; there is no `GapCursor`, `YouTube`, or `CharCount`.
2. `GapCursor`/`CharacterCount`/`Dropcursor`/`TrailingNode`/`Placeholder`/`Focus`/`UndoRedo` are in `@tiptap/extensions`; legacy `@tiptap/extension-*` packages are shims.
3. `StarterKit` already contains lists, Link, Underline, Dropcursor, Gapcursor, TrailingNode, UndoRedo, and CodeBlock. Remove duplicates via `configure` before adding ListKit, `Dropcursor`, `Gapcursor`, `CodeBlockLowlight`, or collaboration undo.
4. React `BubbleMenu`/`FloatingMenu` must be imported from `@tiptap/react/menus`; the extensions of the same names require a DOM `element` and are a different API. Don't use both at once.
5. For `DragHandle` in React, use `@tiptap/extension-drag-handle-react`'s component (which needs `nested` props/children) and don't also register the vanilla extension.
6. `TableOfContents` is separate from `TableKit`; `getIndex` defaults to `getLinearIndexes` (pass `getHierarchicalIndexes` for `1, 1.1, 1.1.1`), and it only sees nodes matched by `anchorTypes` (default `heading`).
7. `Details` open state is NOT persisted by default: `persist: false`. Use `Details.configure({ persist: true })` if state must survive reloads.
8. `TextStyleKit` children default to `types: ['textStyle']`, so the `textStyle` mark must be enabled for color/font/size/line-height/background to apply to text. Node-level usage requires adding node type names to `types`.
9. Markdown: named import only; must include `Markdown` in extensions and a string initial content when `contentType: 'markdown'`. Without the extension, `editor.getMarkdown`/`editor.markdown` are missing.
10. The `.d.ts` JSDoc in some installed packages shows stale examples: `@tiptap/extension-mathematics/utils` (subpath not exported) and `addUniqueIds` (actual helper `generateUniqueIds`). Trust runtime/exported names, not comments.
11. `CharacterCount` limit mode is `textSize` unless set to `nodeSize`; `autoTrim` exists in v3.35.2.
12. Math commands use `latex`, not `content`; Image uses `src`, Audio uses `src`, YouTube uses `src`, Twitch uses `src` (and optional `time`).
