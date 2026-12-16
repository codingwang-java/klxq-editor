# Premium & Cloud Module Behavior — Local-Clone Notes

Research date: **2026-12-16**. Sources are the official `tiptap.dev` documentation, read through its `.md` endpoints (for example `https://tiptap.dev/docs/editor/markdown.md`). Each section lists the pages used.

This file answers one question: **what behavior must a browser-only, credential-free Tiptap clone reproduce so that the premium/cloud features are recognizable and useful?** It separates behavior that is actually client-side (policy checks, decorations, conversion orchestration, Markdown parsing) from behavior that depends on Tiptap's service (real-time sync, model orchestration, DOCX/PDF rendering, comments API/webhooks).

Only this report file was added; no application source or existing docs file was changed.

## 0. Availability at a glance

| Module | Official status | Pro/private npm package | Cloud/service dependency | What a local clone can do |
|---|---|---|---|---|
| AI Toolkit | Paid add-on, Beta | Client: `@tiptap-pro/client-ai-toolkit`; server extension package is open source | Cloud API + JWT for server toolkit; client needs only the user's model endpoint | Tool schemas, JSON edit/query operations, review decorations, tracking, streaming UX |
| Comments | **Start plan** | `@tiptap-pro/extension-comments`, `CommentsKit` | Requires Tiptap Document server (`TiptapCollabProvider`); REST API/webhooks | Thread/mark model, anchor tracking, sidebar UI, events, resolve/reopen |
| Compare | **Paid add-on** (contact sales) | `@tiptap-pro/compare` | Compare itself is headless and runs in browser/Node/worker; private registry entitlement | Diff changesets, decoration rendering, tracked-change display |
| Split View | Paid add-on requiring Compare | `@tiptap-pro/extension-split-view` | None beyond package; works with Pages | Source/result two-pane review with spacer-filling logic |
| SnapshotCompare | Legacy Team-plan feature | `@tiptap-pro/extension-snapshot-compare` | Tiptap Document server + Snapshot version history | Local snapshot diff if versions are stored locally |
| Conversion | **Start plan**, Beta | `ConvertKit`/conversion extensions | DOCX/PDF/ODT/EPUB/DOC service needs a Convert JWT; **DOCX export extension works locally**; Markdown local | Local import/export adapters, warnings; not server layout fidelity |
| Content Protection | Pilot, Alpha | `@tiptap-pro/extension-content-protection` | **Client-side only** | Fully mimicable policy enforcement, redaction, clipboard rules |
| Slots | Pilot, Alpha | `@tiptap-pro/extension-slot` | **Client-side only** | Fully mimicable node/attr model and validation |
| Variables | Pilot, Alpha | `@tiptap-pro/extension-variable` | **Client-side only** | Fully mimicable references/renderers |
| Diagrams | Pilot program, Alpha | `@tiptap-pro/extension-diagrams` (+ ECharts) | Rendering runs locally/worker/iframe; some renderers require a Pele server for raster/export | Most chart/diagram authoring and SVG/PNG export |
| Whiteboard | Pilot program, Alpha | `@tiptap-pro/extension-whiteboard` | Local board editing; optional Yjs collaboration | Shapes, frames, camera, JSON/SVG/PNG export/import |
| Collaboration | Core Yjs/Hocuspocus is open source; hosted/on-prem service is paid | Provider `@tiptap-pro/provider`; Snapshot pro | A sync server for real multi-user sync; cloud for auth/storage/version history | Single-tab Yjs, awareness and carets if you run any sync backend |
| Pages | **Team plan**, Beta, Pro package | `@tiptap-pro/extension-pages`, Pages TableKit, Page Break | None for layout itself; Conversion JWT only if DOCX conversion is used | Visual page layout and overlays; not exact engine pagination |
| Tracked Changes | **Paid add-on, not included in any plan** | `@tiptap-pro/extension-tracked-changes` | None; can be used without cloud, works with Yjs | Suggestion model, accept/reject, review UI; high-value mimic |
| Markdown | **Open source**, Beta | `@tiptap/markdown` (public npm) | None | Full local parsing/serialization |

> Marketing/plan tags change. These are the tags shown by the docs on the research date. Also note an internal inconsistency: this repository's `FEATURE_CATALOG.md` tags Pages as “开源”, while the official Pages guide states **Team plan / Pro package**. The official guide should win.

Recurring conventions used below:

- Tiptap `Transaction` is the unit of local edit; review features usually write **ProseMirror marks/attrs** on the normal document and render them with decorations, rather than keeping a parallel document.
- Suggestion-style UI is often **decoration-only** (not in `getJSON()`), whereas Tracked Changes and Comments are persisted in document attributes/Yjs state. A clone must distinguish these two modes.
- Cloud auth, real-time fan-out, storage, REST APIs and webhooks cannot be recreated in a browser. Everything else in this report is implementation guidance for local emulation.

---

## 1. AI Toolkit

Docs: [overview](https://tiptap.dev/docs/ai/ai-toolkit/overview.md), [install](https://tiptap.dev/docs/ai/ai-toolkit/install.md), [server REST API v4](https://tiptap.dev/docs/ai/ai-toolkit/api-reference/rest-api.md), [Tiptap Query](https://tiptap.dev/docs/ai/ai-toolkit/api-reference/tiptap-query.md), [review options](https://tiptap.dev/docs/ai/ai-toolkit/api-reference/review-options.md), [editor context](https://tiptap.dev/docs/ai/ai-toolkit/api-reference/editor-context.md), [client overview](https://tiptap.dev/docs/ai/ai-toolkit/client/overview.md), [client tools](https://tiptap.dev/docs/ai/ai-toolkit/client/agents/tools.md), [client review options](https://tiptap.dev/docs/ai/ai-toolkit/client/api-reference/review-options.md), [selection awareness](https://tiptap.dev/docs/ai/ai-toolkit/client/agents/selection-awareness.md), [schema awareness](https://tiptap.dev/docs/ai/ai-toolkit/client/agents/schema-awareness.md), [streaming](https://tiptap.dev/docs/ai/ai-toolkit/client/agents/streaming.md), [comments agent](https://tiptap.dev/docs/ai/ai-toolkit/agents/comments.md), [tracked changes agent](https://tiptap.dev/docs/ai/ai-toolkit/agents/tracked-changes.md).

### 1.1 Two surfaces, one agent contract

- **Client toolkit.** Register the `AiToolkit` editor extension, then use `getAiToolkit(editor)`. It executes tool calls locally inside the editor. No Tiptap API key is needed; your app supplies the model/provider. Tool definitions are published for Vercel AI SDK, LangChain.js, OpenAI, Anthropic, Mastra and for custom loops.
- **Server toolkit.** `@tiptap/ai-toolkit` is an open-source extension used with Tiptap's paid AI service. You send `editorContext` (schema info) plus the document, plus a JWT; the service picks tools, runs a model, and returns tool calls/results. The service can address a cloud document or an inline JSON document.
- **Agent surface.** The model loop is developer-owned in the client path (you pass tool schemas into the model, execute returned calls, feed results back). The server path returns a **system prompt** and **tool definitions** (`fetch-tools`), and executes tools through `execute-tool`. It does not replace your chat UI. `getEditorContext(editor)`/`getHtmlSchemaAwareness()` are what make the model aware of the editor schema and selection.
- For a local clone, the clean abstraction is:
  ```
  agent.request({ prompt, selection, schema, tools }) -> model -> toolCall[name,input]
  -> local executor(toolCall) -> toolResult + docChanged -> model
  ```
  Keep the tool names and input shapes close to the official ones so saved prompts/fixtures remain compatible.

**Tools and operations**

| Tool | Available | Behavior to mimic |
|---|---|---|
| `tiptapRead` | Client/server | Read document content/ranges. Client API exposes text/HTML/JSON/Markdown reads and chunked reads for long output. Reads should include stable node identity (`_hash` on the server) so later edits can target nodes. |
| `tiptapEdit` | Client/server | Apply sequential edits. Client toolkit exposes `insertText`, `insertHtml`, `insertJson`, `streamText`, `streamHtml`, positions/ranges. Server form is `{document,tool:{name,input},reviewOptions}` with an operations array. Each operation can carry `meta`; in tracked-changes mode `meta` can become a comment explanation. |
| `tiptapReadSelection` (`readSelection` on server) | Both | Return the current selection's content **and location**. Client is enabled by default; server tool is off unless requested. |
| `getThreads` / `editThreads` | Both (client tools **disabled by default**) | Read comment threads and create/update/resolve threads. Requires the Comments extension and correct provider wiring. Thread input structures match Comments domain objects. |
| `tiptapQuery` | Server/AI service | A JSON query/edit layer: **1–50 operations**, selectors (`node`, `text`, `content`, `range`) and actions `read`, `replace`, `insertBefore`, `insertAfter`, `setAttrs`, `addMark`, `removeMark`. All operations are atomic: if one fails, no edits from the batch are applied. Selectors use `_hash`, node types/attrs, text incl. case/whole-word, scope, pick. Max 12 selector steps, read window 512–32 000 chars (default 32 000), `meta` ≤ 4 000 chars. Not supported in `stream-tool`. `_hash` IDs are generated on read and preserved on edits. |
| `readDocument`, `replaceDocument` | Server/AI service | Whole-document read/replace; `createDocument` is an alias for `replaceDocument`. |
| `proofread` | Server/AI service | Return suggested edits rather than direct changes; can be coupled to tracked changes/review. |
| `readBoard`, `createShapes`, `arrangeShapes`, `distributeShapes`, `createDiagram`, `updateShapes`, `deleteShapes`, `connectShapes`, `createDocFrame` | Server, board tools (Alpha) | Whiteboard/diagram objects are addressed by shape or element ID. |

**Read/write conventions**

- Attribute values equal to schema defaults are omitted on reads; `hiddenAttributes` can hide node attrs from the model, hidden attrs are preserved and ignored on writes, and `_hash`/tracked-change attrs cannot be hidden. For a faithful local mimic, give every node an internal stable ID but do not leak it in normal `getJSON()` output.
- Invalid content from a model (unsupported node/attr): the server may drop invalid content by default or fail with `422 invalid_document_content` when configured (`onInvalidContent: 'error'`). Locally validate against the schema, return structured per-node issues, and never silently mutate if strict mode is chosen.
- `uid`/unique IDs configurable via `uniqueId` (`attributeName`, default `id`) in fetch-tools; this is about user-defined node IDs, not `_hash`.

### 1.2 Review modes

Client modes (the interesting product behavior):

| Mode | Document behavior | UI |
|---|---|---|
| `disabled` (default) | Direct edits | No review affordance |
| `review` | Edit is applied to the document **and** feedback marked as reviewable suggestions; user can accept/reject afterwards | Inline suggestions + review controls |
| `preview` | Proposed change is shown **before** being applied; nothing is written to the document until accepted | Inline preview of proposed content; accept/reject |
| `trackedChanges` | Uses the Paid Tracked Changes extension; edits become persistent tracked marks until accepted/rejected | Standard tracked-change styling and accept/reject |

- Client `ReviewOptions`: `displayOptions`, `metadata` (free-form, not internal state), `trackedChangesOptions: {userId, userMetadata?}`, `commentsOptions: {threadData?, commentData?}`, `useDiffUtility` (default true), `diffUtilityOptions`. With comments enabled, operation `meta` can become a **comment thread linked to the change**. `metadata` should be preserved in feedback events.
- Suggestions are **ephemeral decorations**, per user, so they do not corrupt `getJSON()`. Typical DOM hooks: `.tiptap-ai-suggestion`, diff additions/removals, change groups and sub-changes; the docs demonstrate an “Accept all” button. APIs include `getSuggestions()`, accepting/rejecting by suggestion id and accepting/rejecting all; `acceptSuggestion()` returns `aiFeedback.events` (accepted flags) that you can feed back to the model. Suggested UI: put accept widgets at `range.to`.
- Server `reviewOptions.mode` is only **`disabled` or `trackedChanges`** (default disabled). Server tracked-changes defaults: `trackedChangesOptions.userId` falls back to the request user, then `'AI'`; `userMetadata` null. `diffUtilityOptions` defaults: `simplifyChanges: true`, `ignoreAttributes: ['id','data-thread-id','_hash']`, `ignoreMarks: ['inlineThread']`, `changeMergeDistance: 'auto'`, `mode: 'smart'` (also inline/block), `groupInlineChanges: 1`, `expandBlockChanges: ['listItem']`. These defaults are useful when reimplementing local diff-to-suggestion rendering.
- To mimic review: keep a normal transaction path, attach suggestion attrs to inserted/deleted/mark-changed content, render by decoration or mark type, and implement accept/reject as range transforms. Accepting a deletion removes the deleted content; rejecting it restores original marks; accepting an insertion commits it by stripping suggestion metadata. Flattening must preserve nested suggestions (see Tracked Changes).

### 1.3 Streaming

- Client `streamTool(toolCallId, toolName, partialInput, hasFinished)` accepts partial tool input as the model emits it. All calls for a stream must use the same options. On completion, execute the final input; support `onChunkInserted`, error handling, and aborting. The docs show this with the AI SDK `useChat` `input-streaming` state. `AiCaret` extension renders a caret-like streaming indicator while content streams.
- Server `/v4/ai/toolkit/stream-tool`: **POST** for SSE/HTTP streaming and **GET** for WebSocket (docs recommend WebSocket). Event sequence: `start`; repeated `delta` with `tool.input` fragments; for `tiptapEdit`, an `action` event per applied edit; final `completed` containing the same result shape as `execute-tool`. Errors include `delta_before_start`, invalid stream messages, and HTTP errors using the execute-tool JSON shape before streaming begins. Streaming writes should be undoable transactions, not a separate “live text” state.
- Local mimic: consume the model's tool-call deltas, keep a parser/buffer, validate partial JSON at each step, and on finish run the same edit pipeline. Render streaming text through a temporary transaction; only commit when valid. Backpressure/rate limits are not reproducible.

### 1.4 Selection and schema awareness

- **Client selection**: `AiToolkit` can accept an active selection (`setActiveSelection({from,to})`/`getActiveSelection`). The toolkit maps selection through transactions so it remains valid as content shifts. Reading the selection is an explicit tool (`tiptapReadSelection`), not implicit state sent to every call.
- **Server selection**: `readSelection` uses **Awareness from CollaborationCaret** to learn the user's selection. Since Yjs v3.1.0 the editor retains the last selection. The tool's `config.user` must match the caret/awareness user ID; a mismatch means no selection. This only works on a cloud document with live collaboration. Local mimic: store a selection (doc position or anchor) keyed by user ID and map it through transactions locally.
- **Schema awareness**: `getHtmlSchemaAwareness()` returns a prompt describing the HTML each supported node emits, including attributes; `addHtmlSchemaAwareness()` adds custom node definitions `{tag, name, description, attributes:[{attr, value, description}]}`. This lets the model produce valid HTML/JSON. Custom nodes need descriptions; otherwise the model guesses.
- **Server editor context**: `getEditorContext(editor)` returns JSON schema/node info. Store it with a saved document, or send it with `fetch-tools` so the system prompt knows allowed nodes/marks. It does not include the document contents.
- Local mimic: generate one prompt section from extensions (node/mark names, attributes, allowed content) and a short “how to edit” contract. Keep it regenerated when extensions change, not on every keystroke. Include a selection block only when there is a selection.

### 1.5 Cannot be faithfully reproduced locally

- Tiptap's hosted AI service (auth, quotas, model choice, proprietary prompts/tool orchestration, server-side rate limiting, exact change-quality/diff behavior).
- Cloud document session semantics (`45s` collaborator, cloud doc state); comments/REST operations requiring the document server; team/billing entitlements.
- The exact “Tiptap Edit” quality. A local clone can use any model with the same tool contract, but output quality and prompt adherence differ.

**Local-clone checklist for AI:** build the stable JSON read/edit/query engine first, then layered review (ephemeral suggestions → preview → tracked changes), then schema prompt generation, selection mapping, streaming, and finally Comments tool bridging. Keep tool names/inputs compatible with the documented schemas.

---

## 2. Comments / Review

Docs: [overview](https://tiptap.dev/docs/comments/getting-started/overview.md), [install](https://tiptap.dev/docs/comments/getting-started/install.md), [configure](https://tiptap.dev/docs/comments/core-concepts/configure.md), [manage threads](https://tiptap.dev/docs/comments/core-concepts/manage-threads.md), [style threads](https://tiptap.dev/docs/comments/core-concepts/style-threads.md), [commands](https://tiptap.dev/docs/comments/integrate/editor-commands.md), [events](https://tiptap.dev/docs/comments/integrate/editor-events.md), [REST API](https://tiptap.dev/docs/comments/integrate/rest-api.md), [webhooks](https://tiptap.dev/docs/comments/integrate/webhook.md).

### 2.1 Thread model

- Comments are a **Start plan** feature with `@tiptap-pro/extension-comments`. The recommended setup is `CommentsKit` (nodes/plugins) plus a `provider` (a `TiptapCollabProvider`). Threads and comments live in the Yjs document; this is why collaboration is required by the official product.
- A **thread** is a container anchored to a document range; a **comment** is an individual message in that thread. A thread can attach to:
  - inline text (mark-based, default mark name `inlineThread`);
  - block nodes/selected nodes (wrapper node, default `blockThread`);
  - across node boundaries and custom nodes.
- A thread may carry structured `data`; each comment may carry `data` and rich-text content. Threads can be resolved/reopened and deleted/archived. A suggestion may be linked to a comment thread (AI/tracked-changes/metadata integration).
- Anchors are not fixed positions: the extension maps thread ranges through edits, collaboration, and undo; `getThreads` returns each thread with read-only `ranges: [{from,to,type:'inline'|'block'}]`. Multiple anchors are possible. Orphaned anchors are handled by the extension; `deleteUnreferencedThreads` defaults true. `onThreadAnchorRemoved` receives `{editor,threadId,thread,field,removedBy:'edit'|'command'|'undoRedo',defaultHandler}`; calling the default handler is what removes it. `onThreadStateChanged` reports `{resolved,unresolved,deleted,restored}` with `origin:'local'|'remote'`.
- `subscribeToThreads({editor,provider,callback,getThreadsOptions})` yields the current list immediately, then grouped updates in a microtask. `getThreadsOptions.types` defaults to unarchived; pass `['archived','unarchived']` to include soft-deleted threads. Provider methods `getThreads()`, `watchThreads(callback(events,transaction))`, `unwatchThreads()` are available for lower-level synchronization.

### 2.2 Editor commands and events

Commands on `editor.commands`:

| Command | Purpose |
|---|---|
| `setThread({content, data, commentData})` | Create a thread at the current selection and its first comment |
| `updateThread({id, data})` | Update thread metadata |
| `removeThread({id, deleteThread})` | Detach; default soft-delete/archive unless `deleteThread: true` |
| `createComment({threadId, content, data})` / `updateComment({threadId, id, content, data})` / `removeComment({threadId, id})` | Manage comments in a thread |
| `resolveThread({id})` / `unresolveThread({id})` | Review state |
| `selectThread({id, selectAround?, focus?, scrollIntoView?, updateSelection?, triggerClick?})` / `unselectThread()` | Navigate/select a thread; defaults include focusing and scrolling into view |

Events use the `comments:` namespace: `comments:threadCreated`, `threadUpdated`, `threadResolved`, `threadUnresolved`, `threadDeleted`, `threadRemovedFromDocument`; `commentCreated`, `commentUpdated`, `commentDeleted`; `threadSelected`, `threadUnselected`, `threadHovered`, `threadUnhovered`. Payloads include thread/comment snapshots and actor/creator data; see the events page. `findThreadsInDocument(editor, {blockTypeName:'blockThread', markTypeName:'inlineThread'})` helps custom UI locate anchors.

### 2.3 UI and integration

- Default styles cover inline, block, hovered, selected, resolved, unresolved states. Hover styling is transaction-meta driven (`threadMouseOver`/`threadMouseOut`), so sidebars can highlight anchors without touching document content.
- Features to mimic in the browser: inline highlight/anchor UI, block-level comment panels, a thread sidebar, comment composer with rich text, resolve/reopen, edit/delete, overlapping comments, mentions, and staying usable while offline (local cache). Real multi-user sync, permission checks, exports, REST API and webhook notifications are server concerns.
- **Tracked changes integration**: Tracked Changes suggestions can be linked to a comment thread for review workflows; AI review with `commentsOptions` turns operation `meta` into thread/comment data. A local clone should keep a link attribute (suggestion ID ↔ thread ID) rather than duplicating bodies.

### 2.4 Cannot be faithfully reproduced locally

- Real-time thread sync across machines and users; cloud Comments REST API and outbound webhooks; server-side user authentication/thread ownership checks; hosted storage/backups/export and offline merge semantics. A local clone can emulate the API surface over IndexedDB/localStorage and optionally Yjs, but not the hosted service's guarantees.

---

## 3. Compare / SnapshotCompare

Docs: [Compare overview](https://tiptap.dev/docs/compare/getting-started/overview.md), [compare documents](https://tiptap.dev/docs/compare/guides/compare-documents.md), [compare versions](https://tiptap.dev/docs/compare/guides/compare-versions.md), [commands](https://tiptap.dev/docs/compare/api-reference/commands.md), [utilities](https://tiptap.dev/docs/compare/api-reference/utilities.md), [tracked changes guide](https://tiptap.dev/docs/compare/guides/tracked-changes.md), [split view](https://tiptap.dev/docs/compare/guides/split-view.md), [snapshot compare](https://tiptap.dev/docs/collaboration/documents/snapshot-compare.md), [snapshot](https://tiptap.dev/docs/collaboration/documents/snapshot.md).

### 3.1 Compare (the current product)

- Paid add-on. It is **headless**: compare JSON documents/fragments/steps/versions and return a `Changeset`, then render the changeset in an editor with decorations. No document conversion and no cloud round-trip are inherent to the comparison; it runs in browser, Node, or worker.
- Inputs/commands:
  - `compareDocuments({docA, docB, diffOptions?, displayOptions?})` — complete JSON docs.
  - `compareFragments({fragmentA, fragmentB, ...})` — fragments.
  - `compareSteps({stepSequence, compareMetadata?, diffOptions?, handleTrackedChanges?, displayOptions?})` — ProseMirror steps; `handleTrackedChanges: 'asContent'|'showAccepted'|'showAcceptedAndPending'` defaults to `asContent`.
  - `compareVersions({versionA, versionB, compareMetadata?, handleTrackedChanges?, field?, permanentUserDataMapField?, enableDebugging?})` — snapshots/versions. Field defaults to `default`; `permanentUserDataMapField` defaults to `__tiptapcollab__users`; captures `userId` metadata so the resulting suggestions retain authorship.
  - `displayChangeset({changeset, displayOptions})` and `displayChangesetAsTrackedChanges({changeset})`. The latter replaces the editor document with `docB` and converts additions/deletions/replacements/format changes into Tracked Changes suggestions; pending diff suggestions are cleared.
  - `setDiffSuggestions(diffSuggestions)` — empty array clears; `acceptDiffSuggestion(id)` commits and leaves doc unchanged; `rejectDiffSuggestion(id)` restores replaced content; `acceptAllDiffSuggestions({filter?})`; `rejectAllDiffSuggestions`.
  - Utilities: changeset creation returns `{docA, docB, changes}`; changesets have `toJSON()`/`fromJSON()`. Schema serialization/deserialization helpers exist for worker/Node operation. Version helpers fetch snapshots from a provider; snapshots are also available through the Snapshot extension's version list/current version. `TrackedChangesDocumentFactory().fromChangeset({changeset, schema})` yields `{doc, trackedChanges}` for rendering.
- Styling: custom diff decorations can be rendered through `displayOptions`; default CSS uses diff types (e.g. `removed`) and change metadata. Diff severity/grouping is computed by the add-on.
- Split view: a paid add-on that also requires Compare. It shows three synchronized editors around Tracked Changes: the main/result editor (source of truth), the **before** editor (deleted/unchanged context), and the **after** editor (added/unchanged context), with spacer blocks filling height differences. Setup uses `createSplitView({mainEditor, beforeEditor, afterEditor, createSpacer?})`; the manager exposes `getMainEditor()`, `getBeforeEditor()`, `getAfterEditor()`, `update()`, `destroy()`. Accept/reject actions are mirrored across all three editors. Spacers are visual only and never saved; custom spacer factories receive `{document, side: 'original'|'modified'}` and their height/visibility is managed. CSS variable `--tiptap-split-view-spacer-background` and `.tiptap-split-view-spacer` control styling. Each editor has its own undo stack (no shared undo). Schemas must be identical/compatible and each editor can belong to only one active manager. The manager is destroyed if any connected editor is destroyed. Works with Pages if page format/margins/headers/footers/zoom align.
- Performance: comparisons are synchronous and can block; run in a Worker and cache changesets. This is a good local implementation rule too.

### 3.2 SnapshotCompare (legacy)

- `@tiptap-pro/extension-snapshot-compare` requires a `TiptapCollabProvider` and `provider.user` (authenticated user ID) so user data can be mapped onto diffs. It compares two snapshots (default latest) and renders marks/decorations in a preview mode.
- API surface: storage `isPreviewing`, `diffs`, `previousContent`; commands `compareVersions({fromVersion, toVersion, hydrateUserData, onCompare, enableDebugging})`, `showDiff`, `hideDiff`; `mapDiffToDecorations({diff, tr, editor, defaultMapDiffToDecorations})` returns a `Decoration`/set or null. Diff entries carry user attribution (`userId`, color). `hideDiff` restores the document. Compare supersedes it with more flexible document/step/version modes and tracked-change rendering.

### 3.3 Local mimic and gaps

- Locally: implement diff at two levels — (a) structural JSON diff (blocks/attrs/marks) and (b) ProseMirror step diff. Produce a changeset with ranges and op types (insert/delete/replace/markChange), store old/new content, and render decorations. If Tracked Changes exist, map accepted/pending states using the documented `handleTrackedChanges` policy. Run diff in a Worker for large docs. Split View is reproducible with three editors + CSS grid and a spacer generator, using Tracked Changes as the source of pending suggestions.
- Hard/impossible: the paid Compare package and its exact diff heuristics/output; SnapshotCompare's cloud version storage/auth and user-mapping data. Local versions can be emulated (store Yjs snapshots or JSON), but not real server snapshot ranges or team-level versioning.

---

## 4. Conversion

Docs: [overview](https://tiptap.dev/docs/conversion/getting-started/overview.md), [feature support matrix](https://tiptap.dev/docs/conversion/getting-started/feature-support-matrix.md), [DOCX import REST](https://tiptap.dev/docs/conversion/import/docx/rest-api.md), [DOCX import extension](https://tiptap.dev/docs/conversion/import/docx/editor-extension.md), [DOCX export REST](https://tiptap.dev/docs/conversion/export/docx/rest-api.md), [DOCX export extension](https://tiptap.dev/docs/conversion/export/docx/editor-extension.md), [Markdown import REST](https://tiptap.dev/docs/conversion/import/markdown/rest-api.md), [Markdown export extension](https://tiptap.dev/docs/conversion/export/markdown/editor-extension.md), [PDF export](https://tiptap.dev/docs/conversion/export/pdf/editor-extension.md).

### 4.1 Shape

- Conversion is a **Start plan, Beta** Pro package. The pipeline is: source file → conversion service → Tiptap JSON → your editor (rendering depends on installed extensions) → export serialization → service for final format. It is not OCR, not a renderer, and not asynchronous jobs; every REST endpoint is synchronous.
- Import support: **DOCX** and **Markdown**. Export: **DOCX, PDF, ODT, EPUB, Markdown, DOC**. (The docs' overview omits DOC from the main sentence but the support matrix includes legacy DOC export.)
- Cloud-only paths require JWT with `aud: "Convert"` and permission `Convert` (plus `Documents:Write` when reconciling comments during import). `Authorization: Bearer <token>`. Endpoints on `https://api.tiptap.dev` (EU) or `https://api-us.tiptap.dev` (US); endpoint families are `POST /v2/convert/import/docx`, `POST /v2/convert/export/docx`, `POST /v2/convert/fonts/convert` (plus `import/markdown` and other `export/{format}`). Service is synchronous; results include data plus conversion `logs` (warnings/errors).
- Required extension kit for document-like export is `ConvertKit` (canonical superset of editor extensions) + ConvertTableKit; Pages is required for layout (page format, margins, headers/footers, footnotes/endnotes, page breaks). Without matching extensions, unsupported content is dropped/warned on export.

### 4.2 Import

- DOCX import via editor extension (`importDocx({file, onImport?, token?, headers?, imageUploadConfig?})`) replaces document content after conversion and focuses. Configure the token; tokens are short-lived and passed per call. Images are uploaded according to `imageUploadConfig`; without images, the file still converts.
- REST DOCX import accepts multipart: the file plus options such as `imageUploadConfig`, ProseMirror node/mark overrides, CSS extraction, placeholders, `documentName` (required for keeping comments in sync with the Documents server), `taskLists: 'import'|'ignore'` (default ignore), `trackedChanges: 'preserve'|'accept'|'reject'` (default accept). Import response contains converted JSON plus logs; cloud imports can also return headers/footers/footnotes/endnotes/comments for Pages/Documents integration. The editor extension automatically applies headers/footers when Pages is installed.
- Markdown import (REST) converts Markdown to JSON; the local open-source Markdown extension handles Markdown import in-editor without a service.

### 4.3 Export

- **DOCX export can run entirely locally** using the exported editor extension; no token is required for the conversion step. REST export is also available for DOCX and accepts the JSON and options. Images that cannot be encoded/uploaded are handled per config; node attrs are inferred from the node where possible.
- Export options for the DOCX extension include `exportType: 'blob'|'buffer'|'stream'|'string'`, `repeatTableHeaderRows` (default false), `documentName`, and custom node handling. Markdown export via the conversion extension is local: it uses the open-source `@tiptap/markdown` manager's `getMarkdown()` and returns the Markdown (with an on-complete callback).
- **PDF, ODT, EPUB, DOC** are built by exporting DOCX and submitting it to the service for conversion; they require a token and are not exact-layout guarantees. PDF is not a browser print path; the service handles fonts via `/fonts/convert`.
- Export fidelity is bounded by the supported node/mark set: unsupported content is dropped or warns, the export is not a full Word feature clone. DOCX import/export supports comments (import into the Documents server) and headers/footers/footnotes; TOC, text boxes, SmartArt, WordArt, hidden text, RTL, tabs, sub/superscript, math and floating images have documented gaps (see the matrix).

### 4.4 Local-clone plan

- Implement an internal `convert` adapter:
  - `importDocx` using a browser library (e.g. mammoth or a custom WordprocessingML parser) → ProseMirror JSON, with warnings for unsupported content.
  - `exportDocx` using a browser DOCX writer; support tables, lists, marks, images, paragraph styles, page breaks, headers/footers where feasible. This can match the “DOCX works without cloud” property but not Tiptap's exact fidelity.
  - Local PDF via print CSS/`window.print()` or a JS PDF library; ODT/EPUB via dedicated JS libraries. All are approximations.
  - Markdown import/export uses the local Markdown extension rather than a service.
- Cannot reproduce: Tiptap's server-side DOCX/PDF/ODT/EPUB/DOC layout, pagination, font embedding and complex Word/Office semantics; exact warning lists; conversion of comments into a Documents server; the synchronous cloud API and tokens. Be explicit in the UI that local conversion fidelity is lower.

---

## 5. Composable Docs: Content Protection, Slots, Variables

Docs: [Content Protection overview](https://tiptap.dev/docs/composable-docs/content-protection/getting-started/overview.md), [policy reference](https://tiptap.dev/docs/composable-docs/content-protection/api-reference/policy.md), [CP commands](https://tiptap.dev/docs/composable-docs/content-protection/api-reference/commands.md), [rendering](https://tiptap.dev/docs/composable-docs/content-protection/api-reference/rendering.md), [Slots overview](https://tiptap.dev/docs/composable-docs/slots/getting-started/overview.md), [slot concepts](https://tiptap.dev/docs/composable-docs/slots/api-reference/concepts.md), [slot commands](https://tiptap.dev/docs/composable-docs/slots/api-reference/commands.md), [slot events](https://tiptap.dev/docs/composable-docs/slots/api-reference/events.md), [slot validation](https://tiptap.dev/docs/composable-docs/slots/api-reference/validation.md), [Variables overview](https://tiptap.dev/docs/composable-docs/variables/getting-started/overview.md).

All three are **Pilot/Alpha and client-side only**. There is no server policy engine; if you save a document server-side, the application enforces rules wherever it exposes editing.

### 5.1 Content Protection policies

- Package `@tiptap-pro/extension-content-protection`. A policy is JSON:
  ```json
  { "version": 1,
    "rules": [
      { "id": "locked-title",
        "selector": { "target": "node", "node": { "types": ["heading"], "attributes": [...] } },
        "permissions": { "read": true, "edit": false },
        "reason": "Fixed legal heading" }
    ] }
  ```
  Selectors can target nodes by type/attributes, node content, children, marks/mark types/mark content/mark attrs, and specific nodes. “read:false” hides a subtree; “edit:false” blocks mutations. Rules compose; **priority/ordering matters with deny winning ties** (the docs' precedence rules). Check the policy reference for all selector operators (`eq`, `in`, `exists`, …).
- Semantics to mimic:
  - `edit:false` on a node protects its existence, type, attrs and/or content per the selector. A `node` target can protect the node (delete/insert/retype/move); `nodeContent` protects text/descendants but may allow node attrs; children-only can allow nested editing; attribute-level rules are possible.
  - `read:false` redacts the selected subtree. Redaction UI is provided by `renderRedaction({inline,text,label})`; default redacted text is `[Hidden content]`; the default DOM element is non-editable and has `data-content-protection="redacted"`. The doc must still keep the hidden content in storage, but `getJSON()`/`getHTML()` expose it to privileged code! `getReadableContent` is the projection for untrusted consumers. Do not mount custom NodeViews for hidden content (avoid leaking via UI).
  - Enforce at the transaction/filter level (ProseMirror `filterTransaction`): reject or partially trim transactions touching prohibited content. Pasting/Word/HTML inserts are **all-or-nothing**: if any part is unauthorized, reject the whole transaction (and do not leak clipboard content). Cutting is refused when it would delete unauthorized content; copy redacts unauthorized text using the configured `redactionText`.
  - Local undo must also be checked. In collaboration, local policy applies to local edits; **incoming Yjs updates bypass local checks**, so policies are not a security boundary for remote content. Read redaction can still be applied locally to remote content.
  - Commands: `setContentProtectionPolicy({policy})` (returns boolean), plus helpers to inspect/render. Policies are validated; invalid policies fail. No user/role system is built in — your app decides which policy to install per user/session.
- For a local clone this is highly reproducible: one policy object, a transaction filter, decorations for redacted ranges, a read-only projection, and clipboard handlers. Do not promise it prevents modifications by a user with devtools access.

### 5.2 Slots

- Package `@tiptap-pro/extension-slot`. Adds block/inline slot nodes (and value-slot variants) with `attrs: {id, config}`. A slot is a **field** in a template, e.g. `blockSlot` with `config:{label:'Summary', required:true}`. Config supports label, instructions, placeholder, default content, required, allowedBlocks/allowedInline, `allowText`, `allowedMarks`, constraints (min/max length and children, pattern, values), nesting rules, validators, cross-field rules and metadata; value slots bind an atomic value with `defaultValue`, `input` and `options`.
- Commands include `insertSlot`, `setSlotValue`, `setSlotValues`, `wrapInSlot`, `fillSlot`, `fillSlots`, `clearSlot`, `dissolveSlot`, `removeSlot`, `selectSlotContent`, `moveSlot`, `updateSlotConfig`, `repairSlotIds`, `focusSlot`, `focusNextSlot`, `focusPreviousSlot`, `invalidateSlotValidation`. Validation is explicit (`validateSlot`, `validateSlots`, `validateSlotConfig`, `validateEditorSlots`), not a hard block: invalid edits can exist and are reported. Events: `slotsUpdate` (snapshot), `activeSlotChange`, `slotValidationUpdate`, `slotValidationError`, `slotCommandRejected`. Get slots via `getSlots(editor)`.
- A filling policy (`createSlotFillingPolicy({editableSlotIds})`) lets an application allow editing only inside listed slots while protecting the template's structure — a natural composition with Content Protection.
- Slot IDs/config are document content and sync through collaboration; runtime filling permissions/validation remain local. IDs should be repaired when documents are merged. Custom NodeViews bind to a `SlotValueController` (create with `createSlotValueController`, render with `createDefaultSlotValueView`) for value slots.
- Local mimic: node types + attrs, commands, a snapshot emitter, and a validation report. UI can be supplied by the app. Rho/cloud features: none documented; this is client-side.

### 5.3 Variables

- Package `@tiptap-pro/extension-variable`. Configure static values (`Variable.configure({variables:{customer:'Ada'}})`) or add at runtime via `addVariable`; `insertVariable({name})` inserts a reference; `setVariable({name,value})` updates every reference's display. Values are owned by the application; the document stores references. Resolvers allow computed values. Variables are client-side-only and **do not sync runtime values or provide a server API**; a saved document contains references that the application must resolve later.
- Bind variables to slots to synchronize editable content with a single value. For a local clone this is straightforward: a node/mark with a variable name (and optional resolver), decorations/renderer using current value, and update on value change. No cloud dependency.

---

## 6. Diagrams

Docs: [overview](https://tiptap.dev/docs/diagrams/getting-started/overview.md), [chart overview](https://tiptap.dev/docs/diagrams/charts/overview.md), [flow diagram formats](https://tiptap.dev/docs/diagrams/flow-diagrams/formats.md), [editing charts](https://tiptap.dev/docs/diagrams/charts/editing.md), [export](https://tiptap.dev/docs/diagrams/export.md), [commands](https://tiptap.dev/docs/diagrams/api-reference/commands.md), [AI tools](https://tiptap.dev/docs/diagrams/guides/ai.md), [whiteboard vs diagrams](https://tiptap.dev/docs/diagrams/guides/collaboration.md), [renderers](https://tiptap.dev/docs/diagrams/renderers/overview.md).

### 6.1 Node model

- `@tiptap-pro/extension-diagrams` (plus ECharts for the chart renderer). Pilot program, Alpha.
- Two node types, both block nodes:
  - `chart` — attributes include `data` (columns/rows/series), `spec` (type, title, axes, series, colors, labels), `renderer`, `options`, and possibly `source`, `syncedAt`, `delimiter`, `previewUrl`.
  - `flowDiagram` — `format` (`mermaid`, `drawio`, `bpmn`, or a custom renderer ID), `source` (diagram text/XML), title/description, optional `view` (`diagram` or `code`), and renderer options. Sources are stored as data, not flattened to images; undo/collaboration see edits to the data. Mermaid sources are stored without `%%{init}%%` directives/frontmatter.
- `getJSON()` stores values/settings, not the rendered picture. Changing renderer changes appearance without changing the document. Charts can be:
  - typed as a grid after `:::` in an empty paragraph (Quick Input; first line names the chart type);
  - built from tables or pasted rows;
  - loaded from a CSV/JSON URL (source link; app controls URL fetching);
  - inserted from chart syntax/data JSON.

Chart types and data interpretation (from docs): line/area (label column + series), scatter (same; Word export falls back to image when labels are numbers), bar (same, `spec.orientation:'horizontal'` for horizontal), combo, radar, pie/doughnut (label + one series), funnel (label/one value), gauge (first value, range), treemap/tree (paths + first series), sankey/network (one link per row), matrix (grid of words). Native Word chart support applies to line/area/scatter/bar/combo/radar/pie/doughnut/matrix; funnel/gauge/treemap/tree/sankey/network export as images.

### 6.2 Editing and rendering

- Quick Input/typing, table conversion, linked table sources (keeping a chart in sync with a table), CSV/JSON sources, and chart editing through commands rather than direct DOM. Relevant command groups:
  - Charts: `insertChart`, `insertChartFrom`, `importMermaidChart`, `insertFromText`, `convertCodeBlockToChart`, `insertDiagramInput`, `updateChartSpec`, `setChartRenderer`, `updateChartAxis`, `applyChartLook`, `convertChartToImage`, `convertImageToChart`, `redrawChartImage`, `setChartLayout`, `linkChartToTable`, `linkChartSource`, `syncChartData`, `detachChartSource`, `relinkChartSource`.
  - Data: `updateChartData`, `setChartLabelColumn`, `setChartSeriesIn`, `updateChartFrom`, `updateChartFromGrid`, `updateChartFromTable`, `editChartAsText`, `editChartAsTable`, `convertTableToChart`, `convertChartToTable`, `insertLinkedChart`, `updateLinkedTable`.
  - Diagrams: `insertFlowDiagram`, `updateFlowDiagram`, `setFlowDiagramView`, `convertCodeBlockToDiagram`, `insertDiagramFromTable`, `linkDiagramToTable`, `detachDiagramFromTable`, `renameDiagramLane`, `setDiagramNodePosition`, `resetDiagramPositions`.
  - Common: `setDiagramSize`, `setDiagramAlign`, `updateFromText`.
- Mermaid supports many diagram kinds; Mermaid `pie`, `xychart`, `sankey-beta`, `radar-beta`, `treemap-beta` become chart nodes via `importMermaidChart`. draw.io XML and BPMN 2.0 XML have their own renderers (draw.io via iframe from embed.diagrams.net or self-hosted; BPMN via bpmn-js).
- Mermaid editing: double-click text inside the diagram edits the Mermaid source in place (flowchart labels, edges, sequence participants/messages, states, class labels, etc.); Esc cancels, Enter/commit applies. Constraints and a 500 ms undo-merge window are documented. Flowchart node drags use 10-unit increments and store `options.positions` by node ID; `resetDiagramPositions` clears them. Table-derived diagrams cannot be edited as text.
- Renderers must be registered. `mermaidDiagramRenderer` (mermaid.js) or `peleDiagramRenderer`; without one, show the `unavailable` fallback (default “This diagram can't be drawn here.”). Built-in renderers draw untrusted text in a sandboxed iframe or Web Worker so it never runs as page code. Your own renderer must follow the safety guidance. `lazyRendering` (default true), animation/theme options, `resizable`, and `colorScheme` are documented options. Render failures should fall back gracefully, not crash the editor.
- Size/view: diagrams have a stored size and alignment; zoom range 0.25–4 with fit/pan/maximize UI; resizing via handles when enabled. Persisted size lives in the chart spec/options; alignment/view decorations and zoom are local UI.

### 6.3 Export and integrations

- `editor.storage.diagrams.export({pos?}|{data,spec,renderer},{format:'svg'|'png'|'webp'|'jpeg', scale, background, renderer, theme, size, scheme})` returns `{blob, svg, width, height, alt, renderer, raster}`. `exportAll` and `exportDocx({targets?, title?, fallbackFont?, images?})` exist. SVG is possible server-side (Pele) for ECharts/D3 charts; raster and Mermaid/draw.io/BPMN export are browser-only. Export throws `"The Renderer <id> does not allow exporting <format>."` for unsupported combos. In HTML, charts render as `<figure data-type="chart">` wrapping a table; flow diagrams export as an image by default.
- AI helpers: `getChartToolDefinitions(editor)`/`runChartTool` and `getDiagramToolDefinitions`/`runDiagramTool` with tools to insert/update/read/list/describe charts and diagrams; results include `{ok, output, pos?}`. They validate type/renderer support and URL permissions (`allowSourceUrl`). No AI SDK dependency. Board tools connect shapes in Whiteboard.
- Collaboration: **all clients must register Diagrams**, otherwise content is deleted on re-save. Enable `enableContentCheck` to preserve unknown content and flag clients with a content error/read-only state. Diagram updates use normal Yjs transactions. Diagrams with AI review/split view are supported via the generic suggestion and compare layers.
- Word export: charts/diagrams can be embedded in DOCX via `exportDocx`; charts become native Word charts when possible, otherwise images; diagrams are images. Table data backs the chart in the file.

### 6.4 Local mimic and gaps

- Reproducible: store chart data/spec and diagram source as node attrs; render with ECharts and mermaid/draw.io/bpmn.js; add conversion commands, source links, table linkage, quick input and in-place Mermaid editing; export SVG/PNG via canvas. Security: run Mermaid in an isolated frame/worker if content is untrusted.
- Not faithful locally: Tiptap's commercial renderers and exact output, Word native-chart/`exportDocx` fidelity, server-side Pele rendering, the exact AI tool prompt contract and cloud diagram operations. Third-party renderers must be licensed/hosted separately, and draw.io/bpmn editors are large external integrations.

---

## 7. Whiteboard

Docs: [overview](https://tiptap.dev/docs/editor/whiteboard/getting-started/overview.md), [shapes and tools](https://tiptap.dev/docs/editor/whiteboard/guides/shapes-and-tools.md), [frames](https://tiptap.dev/docs/editor/whiteboard/guides/frames.md), [doc frames](https://tiptap.dev/docs/editor/whiteboard/guides/doc-frames.md), [stage and camera](https://tiptap.dev/docs/editor/whiteboard/guides/stage-and-camera.md), [export/import](https://tiptap.dev/docs/editor/whiteboard/guides/export-and-import.md), [commands](https://tiptap.dev/docs/editor/whiteboard/api-reference/commands.md), [events](https://tiptap.dev/docs/editor/whiteboard/api-reference/events.md), [collaboration](https://tiptap.dev/docs/editor/whiteboard/guides/collaboration.md), [tracked changes](https://tiptap.dev/docs/editor/whiteboard/guides/tracked-changes.md).

### 7.1 Document model and tools

- Pilot/Alpha, `@tiptap-pro/extension-whiteboard` (Tiptap ≥3.22.5). The board is **one Tiptap block node**, and each shape is a child node; doc frames contain their own embedded editor. `WhiteboardKit` supplies the required Document/text/undo setup — do not also install Document/StarterKit. The extension is headless: it renders shapes/stage-less board and you add the toolbar/stage.

| Shape | Type/attrs | Notes |
|---|---|---|
| Sticky note | `stickyNote`, text | `sticky-note` DOM type; default 220×160 |
| Geometry | `geo`, `text`, `kind: rectangle|ellipse|diamond|triangle` | Tools R/O/D |
| Free text | `freeText`, text | Tool T |
| Freehand | `freehand`, `points` | Pen tool P; atom-like |
| Frame | `frame`, `name`, grouped shapes | Tool F; atom; sits behind shapes |
| Doc frame | `docFrame`, own document (`docId`) | Tool W; requires `docs` provider |
| Board image | `boardImage`, `src` | Image by URL management |
| Arrow | `arrow`, two ends, label | Tool A; connected ends follow shapes |

All shapes have `id`, `zIndex`; boxed shapes `x/y/width/height` in board units; text shapes carry font size/alignment/font; most support color. Frames act as containers/clipping regions and are never placed inside other frames; arrows may not be in frames; images support URL only.

Tools and default keys: select **V**, hand **H**, note **N**, text **T**, doc **W**, rectangle **R**, ellipse **O**, diamond **D**, frame **F**, arrow **A**, pen **P**, eraser **E**. `setTool` ends text editing; after adding a shape the tool returns to select except pen/eraser. `toolKeys` allows overrides/null/false. `focusBoard` manages keyboard focus. Selection is by shape IDs independent of text selection; Shift toggles, drag moves, corner handles resize, arrow endpoints connect, Ctrl/Cmd+A selects all; only frame borders/name drag frames. Commands cover insert/update/move/duplicate/delete shapes, z-order (`bringToFront`/`sendToBack`), frame grouping (`frameShapes`/`removeFrame`), selection, text editing, style, undo/redo (`undoBoard`/`redoBoard`) and selectors such as `getSelectedShapeIds`, `getActiveTool`, `getToolShapeType`, `getNextShapeStyles`, `createShapeId`, `boardContent`, `stickyNoteContent`, `textShapeContent`, `freehandFromPoints`. `insertShape` is strict (returns false for NaN/Infinity, invalid type, duplicates). Style enums include color black/gray/red/orange/yellow/green/blue/violet, fontSize s/m/l/xl, textAlign start/center/end, font sans/serif/mono, arrowheads none/end/both, arrowheadKind triangle/arrow/dot/diamond/bar, arrowKind straight/curved/elbow, dash solid/dashed/dotted.
- Undo history defaults to depth 50. With `BoardCollaboration`, set `undoRedo:false` because Yjs provides undo semantics.

### 7.2 Frames, doc frames, camera

- Frames: shapes join the frontmost frame under their center; moving a frame moves its shapes; resizing/rotation releases them; copying duplicates the grouping. Frames/arrows never nest. Concurrent collaboration can break grouping. Deleting via `deleteShapes` removes frame + contents; `removeFrame` keeps children. The eraser leaves frames. Frame clipping applies visually except to selected shapes. Export includes frame names. Double-click the name to rename (`data-frame-title`; default “Frame”).
- Doc frames: app supplies `docs: { createEditor({element,docId}), copy({fromDocId,toDocId}), load({docId,content})?, start(docId)? }`. Each doc frame embeds a fully editable Tiptap editor; click a selected frame, press Enter, or call `editShapeText` to edit; Escape exits. `docIdOf`, `getEditedDocEditor`, `getDocEditors`; `docChange({docId})` fires on doc transactions, start/stop, creation. The app owns document persistence; Yjs-arrived docs are not auto-started. Copy/paste creates new doc IDs. Changing frame height follows content.
- Camera: `{x,y,zoom}` is app state. `attachStage({stage, editor, updateCamera})` returns a detach function; stage CSS needs `position:relative; overflow:clip; touch-action:none`, viewport `position:absolute; transform-origin:0 0; margin:0`; `toCssTransform(camera)`. Pan via space-drag, middle mouse, hand tool, wheel/trackpad, touch; zoom via Ctrl/Cmd+wheel, pinch, +/-; fit via Shift+1. Zoom range 10%–400%, fit inset default 64 px, follow animation ~300 ms. Helpers include zoom-to-fit-shapes, scroll-shapes-into-view, zoom-at-stage-center and step zoom. Keep text editing above camera transforms.

### 7.3 Export/import and integrations

- `exportBoard({editor})` returns a JSON board document including embedded doc-frame documents. `importBoard({editor, file, mode:'replace'|'insert'})` returns `{ids, skipped}`; skipped reasons are itemized; `BoardFileError` codes include `version-too-new`, `not-a-board-file`.
- It can also open **Excalidraw** and **tldraw** files with a documented lossy mapping: supported shapes map to sticky note/text/geo/arrow/freehand where possible; colors/fonts snap to the nearest available; rotations, groups, arrows, image crops/flips, tldraw frames/other elements and multiple tldraw pages are skipped/simplified; only the first tldraw page; z-order may change. It does not open `.excalidrawlib` or old tldraw 1 files. Images remain URL-based. Doc frames create new document IDs. Important to show an import report/skipped list to users.
- `exportBoardImage({editor, ids?, background?, padding:16, pixelRatio:2})` and `exportBoardSvg`; the editor must be mounted; resource loads time out after 10 s; HTML text uses `foreignObject`, so background images/canvas/pseudo-elements are not included; Safari doesn't render box shadows; allow roughly 1 s per 1000 notes. Board JSON is the editable round-trip; image/SVG are lossy.
- Collaboration: import the separate `@tiptap-pro/extension-whiteboard/collaboration` entry (because `Collaboration` drops the first change that empties the initial doc). Set awareness user (`provider.setAwarenessField('user',{name,color})`), shape selection and drag via awareness (`selection`, `drag`); utilities `createRemoteMoves`, `createRemoteCursors`, `setRemoteSelections`; `data-remote-selected`/`--remote-selection` need `#RRGGBB`. `shapesMove` events; awareness throttled to ≤10 updates/s. Options mirror `Collaboration`.
- Tracked changes: when the Tracked Changes extension is enabled (default `enabled:false`), pass `shapeElementAttributes: getSuggestionHTMLAttributes` into WhiteboardKit; shape DOM gets `data-suggestion-type` add/delete/attributeChange. `findSuggestions(editor)` lists suggestions; `acceptSuggestion({id})`/`rejectSuggestion` and inserted nodes work as in text. One suggestion ID may cover multi-shape AI operations. Arrows with free ends survive rejection of a deleted shape by keeping the free end. Review styling is provided by the Tracked Changes extension and applies to board shapes.

### 7.4 Local mimic and gaps

- Reproducible: implement the board as a canvas/SVG layer in a single Tiptap node with child shapes; or reuse an open-source whiteboard engine and map its document model. Build the documented tool keys, camera math, shape styles, frames, basic JSON import/export and SVG/PNG export. Excalidraw/tldraw import is feasible via their file schema; expect lossy mapping.
- Not faithful: Tiptap's exact Headless rendering/selection/camera gesture behavior, doc-frame editor lifecycle integration, Yjs awareness queries, proprietary export normalization and tracked-changes integration. Real-time multi-user boards and cloud persistence are impossible without a sync backend. Export of image/SVG is inherently approximate.

---

## 8. Collaboration: Yjs, awareness, snapshots

Docs: [overview](https://tiptap.dev/docs/collaboration/getting-started/overview.md), [install](https://tiptap.dev/docs/collaboration/getting-started/install.md), [awareness](https://tiptap.dev/docs/collaboration/core-concepts/awareness.md), [caret](https://tiptap.dev/docs/editor/extensions/functionality/collaboration-caret.md), [snapshot](https://tiptap.dev/docs/collaboration/documents/snapshot.md), [snapshot compare](https://tiptap.dev/docs/collaboration/documents/snapshot-compare.md), [provider events](https://tiptap.dev/docs/collaboration/provider/events.md), [authenticate](https://tiptap.dev/docs/collaboration/getting-started/authenticate.md).

- Real-time collaboration is Yjs CRDT based. The open-source backend is Hocuspocus; Tiptap offers a cloud/on-prem Document server and a commercial provider. Packages: `yjs`, `y-protocols`, `@tiptap/extension-collaboration`, `@tiptap/y-tiptap` (older `y-prosemirror`), plus `@tiptap-pro/provider` and `TiptapCollabProvider`. The Collaboration extension syncs a field, default `'default'`, into a Y.Doc; content is initialized once and subsequent editor state comes from Yjs.
- Provider config includes `name`, `appId`/`baseUrl`, `token` (JWT), `document`; authentication is a JWT from your backend; environment ID/signing key are server-side. Schema-invalid content from the server is dropped/ignored unless `enableContentCheck` is on (then the editor reports a content error). Collaboration replaces the default history; undo/redo commands and Mod-z/Mod-Shift-z are provided by the extension. Local changes are not a “local-only mode”; the Yjs doc is the source of truth.
- **Awareness/cursors**: `provider.setAwarenessField('user', {name, color, ...})`; the provider emits `awarenessUpdate` (heartbeat) and `awarenessChange` with `states` (added/updated/removed). Client state includes cursor (`cursor` position), selection, mouse position (`mouseX`/`mouseY`) and user info. The open-source `CollaborationCaret` extension renders names/colors/caret selections; color must be a hex `#RRGGBB`; its `render`/`selectionRender` hooks and `.collaboration-carets__caret`/`__label` classes can be customized; `updateUser` command updates local awareness. Awareness is ephemeral and may be throttled; do not persist it in the document.
- **Snapshots/version history** (`@tiptap-pro/extension-snapshot`, Start plan): provider-based versioning. Automatic versions are off by default; if enabled, default interval 30 s **only when content changed**. `setAutoVersioningInterval(seconds)`, `enable/disableAutoVersioning` (provider). A manual `saveVersion(name?, force?, meta?)` creates a version; `fetchVersions` lists; `revertToVersion(version, newVersionName?, currentVersionName?)` creates a backup of unsaved content and a new top version from the chosen one; only the default fragment is reverted, comments are not reverted unless the field is specified. Storage: `currentVersion`, `lastSaved`, `latestVersion`, `provider`, `status`, `synced`, `versioningEnabled`, `versions`; commands `saveVersion`, `fetchVersions`, `enableVersioning`, `disableVersioning`, `revertToVersion`. Version metadata is under `__tiptap` with trigger `websocket|api|autoVersioning|revert`, `changesBy[]`, `triggeredBy`; `user_mapping_authenticator` requires provider `user` = JWT `sub`. Provider methods `listVersions/getVersions/watchVersions/unwatchVersions/createVersion`, preview APIs and WebSocket messages (`versions.list`, `version.create`, `document.revert`, etc.).
- **SnapshotCompare** (legacy) is covered in §3.2; Compare is the recommended successor.
- **Local mimic**: run a Yjs Y.Doc with a local provider (`y-websocket`, `y-webrtc`, BroadcastChannel for multi-tab, IndexedDB persistence). Implement `Collaboration` and `CollaborationCaret` semantics around shared types; store awareness fields, render carets/selection from `awareness.getStates()`. For version history, periodically store Y.Doc snapshots/JSON in IndexedDB and diff them locally; label them like versions but do not claim server-grade history.
- **Cannot reproduce**: real-time multi-user sync across machines without any backend; cloud/on-prem provider auth, ACLs, JWT issuance, backups, webhooks, permanent user maps, server-stored version history and snapshots, and “revert creates a new server version” semantics. A local clone can add optional sync support but cannot include the Tiptap service credentials or guarantees.

---

## 9. Pages: formats, margins, headers/footers, zoom, page breaks

Docs: [overview](https://tiptap.dev/docs/pages/getting-started/overview.md), [install](https://tiptap.dev/docs/pages/getting-started/install.md), [page format](https://tiptap.dev/docs/pages/core-concepts/page-format.md), [options](https://tiptap.dev/docs/pages/core-concepts/options.md), [header/footer](https://tiptap.dev/docs/pages/core-concepts/page-header-footer.md), [page break node](https://tiptap.dev/docs/pages/core-concepts/page-break-node.md), [zoom](https://tiptap.dev/docs/pages/core-concepts/zoom.md), [page gap](https://tiptap.dev/docs/pages/core-concepts/page-gap.md), [footnotes](https://tiptap.dev/docs/pages/core-concepts/footnotes.md), [layout limitations](https://tiptap.dev/docs/pages/core-concepts/limitations.md).

### 9.1 Open-source versus Pro

- **Tiptap core is open source; Pages is not.** The official guide marks Pages as Team plan, Beta and a Pro package from Tiptap's private registry. It requires `@tiptap-pro/extension-pages` plus `@tiptap-pro/extension-convert-kit`/Pages TableKit; **Page Break is also Pro** (`@tiptap-pro/extension-pagebreak`). The repository's catalog tag “开源” for Pages conflicts with this; treat the official docs as authoritative and flag the catalog.
- Pages is a **layout/pagination layer** on top of any Tiptap editor: it adds page boundaries, page formats/margins, headers/footers, page breaks and zoom. It is not a new document schema and not a Word-compatible pagination engine. Layout overlays are visual; content editing remains ProseMirror. Page headers/footers are separate inner editors rendered as overlays. Page breaks are nodes in the main document.
- DOCX import/export requires Conversion; Pages + ConvertKit are needed to map headers/footers/footnotes/endnotes and page layout to DOCX. Conversion adds the JWT/service dependency.

### 9.2 Page formats and margins

Built-in formats use CSS pixels at 96 px/in (fractional pixels preserved):

| Format | Width × height (px) | Margins top/right/bottom/left (px) |
|---|---|---|
| A4 (default) | 794 × 1123 | 95 / 76 / 95 / 76 |
| A3 | 1123 × 1587 | 95 / 76 / 95 / 76 |
| A5 | 559 × 794 | 76 / 57 / 76 / 57 |
| Letter | 816 × 1056 | 96 / 96 / 96 / 96 |
| Legal | 816 × 1345 | 96 / 96 / 96 / 96 |
| Tabloid | 1056 × 1633 | 96 / 96 / 96 / 96 |

Custom formats: `{id, width, height, margins:{top,right,bottom,left}}`; unit helpers include `cmToPixels`/`inchToPixels`; format metadata is exported as `PAGE_FORMATS`. `setPageFormat` applies a format; `onPageFormatChange` option/callback. Page-gap controls: gap size (default 50 px) and gap background (white by default); commands/options `setPageGap`, `setPageGapBackground`. Footers/headers have independent top/bottom margins defaulting to 50 % of the page top/bottom margin, configurable via `setHeaderTopMargin`/`setFooterBottomMargin`.

### 9.3 Headers/footers and placeholders

- Options accept HTML, plain strings or JSON for header/footer, e.g. `header:'<p>...</p>'`; `placeholders` default `{page, total}` supports `{page}`/`{total}` tokens. Flow variants: first-page header/footer (normally empty), odd/even page variants, all toggled via `differentFirstPage`, `differentOddEven` and related commands. Header/footer sub-editors are editable by default (`editableHeader`/`editableFooter`); turn off for locked content. Typography uses `headerFooterExtensions` (default ConvertKit) so exports recognize the nodes.
- Commands (names on the Pages/ConvertKit interface): `setHeader`, `setFooter`, `unsetHeader`, `unsetFooter`, `setHeaderFirstPage`, `setFooterFirstPage`, `setHeaderOdd`, `setHeaderEven`, `setFooterOdd`, `setFooterEven`, `setHeaderEditable`, `setFooterEditable`, `openHeaderEditor({pageNumber})`, `openFooterEditor({pageNumber})`, `closeHeaderEditor`, `closeFooterEditor`; and analogous first/odd/even/editable setters for variants. Storage exposes `headerHTML`/`headerJSON`/`footerHTML`/`footerJSON` (and first/even variants), active editor, current page, distance to next/previous page break.
- Double-click/pencil on a region opens the inner editor; options/callbacks include `onDblClick` for header/footer and zoom. Fields are placeholders only; **body text is literal** — substitution applies in headers/footers. In DOCX export, tokens become real `PAGE`/`NUMPAGES` fields. DOCX import automatically applies header/footer content when Pages is installed.
- Zoom is **view-only**: it does not change content or export. `setZoom`, `getZoom`, `zoom` storage; range 0.25–4 with clamping; default 1; `onZoomChange`. Zoom must not alter page-break positions or layout semantics.
- **Page breaks**: `PageBreak` extension registers a block atom. In normal mode it renders a dashed rule labeled “Page break”; in Pages mode it is invisible and adds layout filler that forces the next content onto a new page. `insertPageBreak` splits at the selection/cursor; if the insertion is at the end, the command inserts a following `nextNodeType` (default paragraph) so the break is visible. Options include `label`, `nextNodeType`, HTML attributes. PageBreak is included in PageKit; conversion kits can disable it (`pagebreak:false`).
- Footnotes/endnotes are supported through ConvertKit (`insertFootnote`, `setFootnotes`, `openFootnoteEditor`, etc.; endnotes equivalents, editing/editability commands, orphan cleanup). They are editor content and/or conversion-layout participants; exact rendering/storage is conversion-kit-specific.
- Limitations to state in a clone: Pages has no per-page custom templates/first-page different layout beyond header/footer rules; it has no built-in browser print support (print CSS is your responsibility); a non-splittable block taller than a page can loop/overflow; tables need Pages TableKit to fragment rows correctly; no true two-page side-by-side spread except by page-gap styling/zoom. Pagination is computed by the extension and can differ across fonts/browsers; do not claim Word-exact layout.

### 9.4 Local mimic

- Build a pagination overlay: a measured page box, content container with transforms for zoom, page decorations, note/header region overlays. For pagination, measure block positions (ResizeObserver) and insert visual break markers/fillers; avoid mutating the document for visual pagination. Page breaks can be real block nodes or visual-only. Header/footer variants need page-number-aware overlays and mini editable fields; placeholders render current page string. Zoom transforms an outer wrapper only. This gives the UX, but exact wrapping, widow/orphan control, table row splitting and footnote placement are hard to match. A simpler alternative: CSS `@page` print layout for print/PDF; it won't provide the in-editor page sheets or headers dynamically.
- Cannot reproduce: Tiptap's exact measurement/break algorithm, DOCX-equivalent pagination, conversion integration with real PAGE/NUMPAGES fields, cloud font metrics. True printed output will differ from Word.

---

## 10. Tracked Changes

Docs: [overview](https://tiptap.dev/docs/tracked-changes/getting-started/overview.md), [install](https://tiptap.dev/docs/tracked-changes/getting-started/install.md), [usage](https://tiptap.dev/docs/tracked-changes/usage/basic-usage.md), [commands](https://tiptap.dev/docs/tracked-changes/api-reference/commands.md), [events](https://tiptap.dev/docs/tracked-changes/api-reference/events.md), [suggestion list](https://tiptap.dev/docs/tracked-changes/guides/suggestion-list.md), [comments integration](https://tiptap.dev/docs/tracked-changes/guides/comments-integration.md), [AI integration](https://tiptap.dev/docs/ai/ai-toolkit/agents/tracked-changes.md).

### 10.1 Model

- Paid add-on that is not included in any plan; `@tiptap-pro/extension-tracked-changes` from the private registry. It does not require the cloud by itself. Enabled with `TrackedChanges.configure({enabled: true, userId, userMetadata})`; userId/userMetadata become suggestion authorship. It requires a normal editor setup (Document/StarterKit etc.) plus the extension.
- When enabled, edits become proposals (suggestions) before being accepted. Eight tracked change types:
  - `add` — insertions
  - `delete` — deletions
  - `replace` — simultaneous delete+insert
  - `markChange` — formatting/mark changes on existing text
  - `attributeChange` — node attributes (e.g. image `src`, custom node config)
  - `split` — block splits (`splitKind:'insertion'` at end of block, `'structural'` within existing content)
  - `sink` — list indent (Tab; nesting one level deeper)
  - `lift` — list outdent (Shift-Tab)
- Suggestions carry author, creation time and a unique ID; content carries suggestion attrs, so `getJSON()` includes them. Continuous edits merge into a single suggestion; nested suggestions can stack when another author edits inside a pending suggestion; atom nodes and tables (row/cell/column insert/delete incl. selections) are tracked. A query API gives find/filter/inspect; `findSuggestions` returns suggestions across the document, **one entry per text node**, so duplicate by `id` before showing a list. Full query API is listed as a capability; the public guide uses `findSuggestions`.

### 10.2 Commands and events

- Mode/user: `enableTrackedChanges()`, `disableTrackedChanges()`, `toggleTrackedChanges()`, `setTrackedChangesUser()`.
- Accept/reject: `acceptSuggestion()`, `rejectSuggestion()` — at the current selection, or with `{id}`; plus `acceptAllSuggestions()`, `rejectAllSuggestions()`, `acceptSuggestionsInRange({from,to})`, `rejectSuggestionsInRange`, `acceptSuggestionsByUser({userId})`, `rejectSuggestionsByUser`. Formatting suggestions are reviewed the same way.
- Programmatic suggestions: `addTrackedInsertion`, `addTrackedDeletion`, `addTrackedReplacement`, `addTrackedMark`, `removeTrackedMark`, `toggleTrackedMark`.
- Events: `trackedChanges:suggestionCreated`, `suggestionAccepted`, `suggestionRejected`, `suggestionRemoved`, `suggestionsChanged`, `suggestionRangeChanged`, `enabled`, `disabled`. Config callbacks can fire on suggestion creation/accept/reject; payloads include id, type, userId, createdAt, from, to, text and suggestion objects.
- Suggestion list UI: import `{TrackedChanges, findSuggestions}`, recompute on `onCreate`/`onUpdate` (or observe events), dedupe by id, show author/time/type and accept/reject buttons calling the commands. Accept/reject by range or user can power batch review; grouped continuous edits appear as one suggestion. This is the core review UX to reproduce.
- **Comments/Review integration**: suggestions can link to comment threads, allowing discussion on a change. The docs provide a comments integration guide and example. With Comments installed, participate via thread IDs/metadata; do not duplicate suggestion content into comments.
- **AI integration**: AI `trackedChanges` review mode uses this extension; `userId` labels AI suggestions, `userMetadata` is optional, and operation `meta` can become a linked comment. Accept/reject commands are the same.

### 10.3 Local mimic and gaps

- Fully reproducible in principle: a suggestion metadata schema on marks/nodes, transaction filter that converts user edits into tracked form when enabled, accept/reject range transforms, grouping/nesting rules, events, and a sidebar built from `findSuggestions`. This is probably the highest-value premium mimic because it enables Review, Compare, AI review and Split View.
- Hard parts: exact merging/grouping heuristics, nested cross-author suggestions, splits/list sink/lift, table cell/row/column transforms, and full query API parity. The market-level behavior can be matched; byte-level parity with the paid extension cannot. No cloud dependency is documented, so no hosted-service limitation applies. Cloud-only pieces are Comments integration (threads sync), Comment API/webhooks, and AI orchestration (model service).

---

## 11. Markdown

Docs: [overview](https://tiptap.dev/docs/editor/markdown.md), [installation](https://tiptap.dev/docs/editor/markdown/getting-started/installation.md), [basic usage](https://tiptap.dev/docs/editor/markdown/getting-started/basic-usage.md), [Markdown Manager API](https://tiptap.dev/docs/editor/markdown/api/markdown-manager.md), [editor API](https://tiptap.dev/docs/editor/markdown/api/editor.md), [extension API](https://tiptap.dev/docs/editor/markdown/api/extension.md), [glossary](https://tiptap.dev/docs/editor/markdown/glossary.md), [conversion Markdown export](https://tiptap.dev/docs/conversion/export/markdown/editor-extension.md).

- **Open source, Beta, public npm**: `@tiptap/markdown`. It provides bidirectional Markdown support: parse Markdown into Tiptap JSON/HTML content and serialize editor content back to Markdown. Installation adds the Markdown extension alongside your nodes/marks (`StarterKit`, Markdown).
- The extension overrides content handling so Markdown is accepted as content (`contentType:'markdown'`; or use the documented JSON/HTML forms) and `editor.getMarkdown()` serializes. API methods cover `setContent`, `insertContent`, `insertContentAt` using Markdown strings/content types; `editor.markdown` exposes the manager.
- `MarkdownManager`:
  - Parse with a MarkedJS lexer (`parse(markdown)` → JSON doc) and render with `serialize(doc)`; it dispatches to per-extension handlers. Utilities `renderNodeToMarkdown(node,parent?,index?,level?)`, `renderNodes(...)`; methods `registerExtension`, `hasMarked`, `parse`; property `indentCharacter`/`indentString`.
  - Extensions participate by implementing `parseMarkdown`/`renderMarkdown` (and tokenizers); helpers `createBlockMarkdownSpec`/`createInlineMarkdownSpec`. Custom node specs can define Markdown parsing/rendering in their extension.
  - Marked options (`marked`, `markedOptions`) are configurable; **GFM tables and task lists** require `markedOptions: {gfm: true}` (default true) **and** the corresponding Tiptap `Table`/`TaskList` extensions installed; otherwise Markdown tables/tasks are not represented in the editor. Table parsing expects one child per cell. Embedded HTML is parsed through the existing HTML parser in the browser; in Node, HTML stays literal because no DOM parser exists.
  - Formatting/style: `indentation: { style:'space'|'tab', size }`; support for Markdown features the installed extensions understand — headings 1–6, paragraphs, blockquotes, code blocks (and language), bullet/ordered lists, bold/italic/strike, links, images, hard breaks, horizontal rules, tables, task lists, inline code. “Supported extensions” is not a fixed list: any extension with Markdown handlers is supported; without handlers, content is unsupported/dropped in serialization.
  - Consecutive empty paragraphs are preserved using non-breaking-space markers in Markdown, because blank lines collapse. Comments/threads are not part of the Markdown output (they are editor/server state). The extension is early-release and may have edge cases; no guarantee of exact CommonMark/GFM round-trip.
- A local clone can fully implement Markdown import/export using an open-source parser/serializer and the same per-node handlers. It cannot reproduce the paid Conversion service's Markdown/libreoffice-like fidelity when paired with DOCX; Conversion's Markdown export extension uses the open-source `getMarkdown()` locally, so that path needs no credentials.
- For interoperability, keep a canonical Markdown dialect (CommonMark + GFM tables/task lists), one handler per node type, and explicit escape rules. Document unsupported nodes and how they fall back (e.g. unknown nodes → their text content). Do not silently lose content without reporting.

---

## 12. Consolidated local-clone plan

**High-confidence, fully local implementations**

1. **Suggestion/review layer** (foundation for Tracked Changes, AI review, Compare, Split View): stored suggestion attributes/marks + decorations; accept/reject single/all/range/user; grouping; event bus; preview mode; comments link field. Start here.
2. **AI tool layer**: JSON read/edit/query/selection/schema awareness; adapter for any model; SSE/streaming tool-call UI; review options mapped onto the local suggestion layer; optional comment creation; agent tool schemas mimicking official names. No Tiptap key needed.
3. **Comments model**: thread/comment nodes/marks, anchors/ranges, events, sidebar UI; local storage or Yjs. Without a sync backend this is single-browser.
4. **Markdown/Markdown-like local conversion**: full Markdown extension; generic DOCX import/export adapter with warning reports.
5. **Content Protection/Slots/Variables**: transaction filtering, redaction, slot validation, variable rendering.
6. **Compare/version flow**: browser diff in worker, decorations, split view; local snapshot store.
7. **Tracked Changes-like UX**: can be built directly from the suggestion layer; no service dependency.
8. **Whiteboard/Diagrams editors**: separate, heavier modules; use open renderers; basic import/export.
9. **Pages layout**: visual approximation; plan for known hard layout cases.

**Requires a server or cannot be matched**

- Real-time multi-user sync across machines, presence/cursors across users, persistence/backups and conflict/ACL semantics of Tiptap Document server.
- Cloud auth/JWT issuance, billing/entitlements, private npm access, quotas, rate limiting, webhooks, Comments REST API, server-side thread auth and cloud exports.
- AI service's hosted model orchestration, exact prompts/tool quality and cloud document sessions; AI model quality generally.
- Conversion service fidelity for DOCX/PDF/ODT/EPUB/DOC/fonts and DOCX tracked-changes/comments round-trips.
- Hosted version history/snapshot storage, permanent user maps and server-generated version metadata; server-side Compare/Word-native chart rendering (Pele/exportDocx).
- Pages' exact pagination/font metrics and Word-equivalent fields; true DOCX export of Pages layout.

**Suggested architecture (browser-only)**

- `Editor` (Tiptap) + local `SuggestionStore` in document attrs; `ReviewController` implements preview/review/tracked changes; `AIToolRunner` uses a typed command/query API (`read`, `edit`, `query`, `selection`, `schema`); `CommentsStore` (IndexedDB or Yjs local) renders sidebar; `Markdown` handlers; `DiffWorker` + `Changeset` renderer; `PagesOverlay`; optional `Yjs + IndexeddbProvider` for multi-tab only. Gate everything behind feature flags and clearly label local-only limitations in the UI.

---

## 13. Uncertainties and evidence notes

- **Plan labels and Beta/Alpha status** are from the docs pages on 2026-12-16; they can change. Pricing/plan claims should be rechecked before being presented as contractual. `Pages` is marked Team plan/Beta by official docs despite the repository catalog's “开源” label; official docs were used.
- The research used the official `.md` endpoints (English content). Localized Chinese pages were not separately cross-checked; where they differ, these notes follow the official English `.md` pages.
- Some doc pages are high-level and omit exact data structures (e.g., comments' Yjs field names, exact Tracked Changes mark attribute schema, Pages command list generated from the Pages/ConvertKit API, diagram node attr names). Those areas describe documented behavior but not every internal attr; an implementation may choose compatible attrs without claiming byte-identical document JSON.
- APIs marked Alpha/Pilot (Diagrams, Whiteboard, Content Protection, Slots, Variables) may change; the docs themselves warn the API can change.
- “ConvertKit” exports only DOCX locally; PDF/ODT/EPUB/DOC and server-side formatting are service-dependent, but DOCX import/export extension paths can be duplicated locally with lower fidelity. The support matrix has many Word feature gaps; check it before promising round-trip parity.
- Split View and AI Caret are not in the requested scope but are noted because they compose with Compare/AI review. AI Toolkit server/board tools are very recent and partly Alpha.
- No claims here are based on modifying or reading Tiptap's private implementation; behavior is derived from public documentation only.
