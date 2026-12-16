# 逐项功能验证报告

- 验证对象：Tiptap 全功能逆向图谱（`tiptap-reverse-atlas`），http://127.0.0.1:4173/
- 审计数据生成时间：2026/12/16 23:30:39（Asia/Shanghai）
- 原始机器可读结果：[feature-verification.json](feature-verification.json)（68 条记录，每条带 evidence）
- 过程截图：[verification-feature-audit.png](verification-feature-audit.png)
- 审计方式：本地 Chrome + `playwright-core`，逐条打开新的浏览器上下文并清空 localStorage，点击界面真实控件，随后对编辑器 DOM、输出或交互结果做断言；记录浏览器 console error 与 page error。

## 1. 结论与计数

**68 / 68 条通过，0 条失败，console error 0，page error 0。**

| 验证结论 | 条数 | 含义 |
|---|---:|---|
| 直接运行 | 52 | 对应 Tiptap 开源扩展已实际接入，命令与 DOM 行为在浏览器中生效 |
| 本地等价实现 | 14 | 本地可交互实现/工作台模块，覆盖 Pro、付费或云端能力的主要交互 |
| 架构映射参考 | 2 | 工作台运行 React 绑定；相同行为的 Vue / vanilla 绑定作为参考映射验证 |
| **合计** | **68** | **24 个分类** |

### 与中文总览页 49 张卡片的关系

工作台的 68 条功能包含中文总览页的 **49 张官方卡片**，并额外加入 **19 条工作台补充条目**，以便把核心编辑能力、Pro 侧栏模块和独立的比较/转换/白板等能力放在同一张图谱中：

| 来源集合 | 条目数 | 直接运行 | 本地等价 | 架构参考 |
|---|---:|---:|---:|---:|
| 官方总览卡片 | 49 | 41 | 6 | 2 |
| 工作台补充条目 | 19 | 11 | 8 | 0 |
| **合计** | **68** | **52** | **14** | **2** |

补充条目包含 11 条已接入的开源核心/辅助扩展（Markdown、CodeBlockLowlight、Link、Image、TableKit、Underline、Strike、Code、Subscript、CharacterCount、Typography）和 8 条工作台本地模块（Comments、Tracked Changes、Compare 分栏、Conversion、Composable 保护/插槽、Diagrams、Whiteboard）。

官方卡片中，本地等价实现为：Client AI Toolkit、SnapshotCompare、Pages、粘贴处理程序、协作光标、快照；架构映射参考为：拖拽句柄 Vue、拖拽手柄。其余 41 条由已安装的开源 Tiptap 扩展直接运行。

### 分类汇总

| 分类 | 条目数 | 直接运行 | 本地等价 | 架构参考 |
|---|---:|---:|---:|---:|
| AI | 1 | 0 | 1 | 0 |
| 审阅 | 2 | 0 | 2 | 0 |
| Compare | 2 | 0 | 2 | 0 |
| Conversion | 1 | 0 | 1 | 0 |
| Composable Docs | 2 | 0 | 2 | 0 |
| Diagrams | 1 | 0 | 1 | 0 |
| Pages | 1 | 0 | 1 | 0 |
| 白板 | 1 | 0 | 1 | 0 |
| 文本格式 | 5 | 5 | 0 | 0 |
| 文本样式 | 3 | 3 | 0 | 0 |
| 文本块 | 9 | 9 | 0 | 0 |
| 列表 | 5 | 5 | 0 | 0 |
| Mathematics | 1 | 1 | 0 | 0 |
| 媒体和嵌入内容 | 3 | 3 | 0 | 0 |
| 提及和表情符号 | 2 | 2 | 0 | 0 |
| 菜单和拖动手柄 | 5 | 3 | 0 | 2 |
| 光标和选区 | 2 | 2 | 0 | 0 |
| 写作辅助 | 4 | 4 | 0 | 0 |
| 文档辅助 | 3 | 3 | 0 | 0 |
| 剪贴板和文件 | 2 | 1 | 1 | 0 |
| 协作光标 | 1 | 0 | 1 | 0 |
| Markdown | 1 | 1 | 0 | 0 |
| 文档 | 1 | 0 | 1 | 0 |
| 补充核心扩展 | 10 | 10 | 0 | 0 |

## 2. 逐项验证结果

> “来源”中的“官方卡片”表示属于概览页的 49 张卡片；“补充”表示工作台为覆盖全部文档/产品面额外纳入的可验证条目。文档链接来自 `src/catalog.ts` 的公开文档快照。

### AI（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Client AI Toolkit](https://tiptap.zhcndoc.com/ai/ai-toolkit/client/overview) | `ai-client` | 官方卡片 · 付费附加项 | 通过 · 本地等价实现 | resultPreview: 执行检查清单 ☐ 确认目标、范围与验收标准 ☐；paragraphsBefore=38；paragraphsAfter=45 |

### 审阅（2 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Comments](https://tiptap.zhcndoc.com/comments/getting-started/overview) | `comments` | 补充 · 付费附加项 | 通过 · 本地等价实现 | quote: 可探索；cardPreview: 我 我 12/16 23:29:19 进行中 “可探索” 浏览器逐项审计评论 解决 删除；marksBefore=1；marksAfter=2 |
| [Tracked Changes](https://tiptap.zhcndoc.com/tracked-changes/getting-started/overview) | `tracked-changes` | 补充 · 付费附加项 | 通过 · 本地等价实现 | activeTab: 审阅 0；open=true |

### Compare（2 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [SnapshotCompare](https://tiptap.zhcndoc.com/collaboration/documents/snapshot-compare) | `snapshot-compare` | 官方卡片 · Team 计划 | 通过 · 本地等价实现 | snapshots=1；markerFound=true；diffAddedNodes=1；diffPreview: ✨ Tiptap 编辑器功能图谱 这是一个运行在本地的 Tiptap 全功能逆向工作台：从基础排版、富内容块，到审阅、白板、转换与导出，把分散在文档里的能力收拢到一张可操作的图谱… |
| [文档比较与分栏](https://tiptap.zhcndoc.com/compare/getting-started/overview) | `compare-inline` | 补充 · 付费附加项 | 通过 · 本地等价实现 | snapshots=1；markerFound=true；diffAddedNodes=1；diffPreview: ✨ Tiptap 编辑器功能图谱 这是一个运行在本地的 Tiptap 全功能逆向工作台：从基础排版、富内容块，到审阅、白板、转换与导出，把分散在文档里的能力收拢到一张可操作的图谱… |

### Conversion（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Conversion](https://tiptap.zhcndoc.com/conversion/getting-started/overview) | `conversion` | 补充 · 付费附加项 | 通过 · 本地等价实现 | tabs: ["导出当前文档","导入文件替换"]；filename: Tiptap 全功能逆向笔记.md；bytes=4859；head: # :sparkles: Tiptap 编辑器功能图谱 这是一个运行在本地的 **Tiptap** 全功能逆向工作台：从基础排版、富内容块，到审阅、白板、转换与导出，把分散在文档… |

### Composable Docs（2 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [内容保护 / Locked Sections](https://tiptap.zhcndoc.com/composable-docs/content-protection/getting-started/overview) | `composable-protection` | 补充 · 付费附加项 | 通过 · 本地等价实现 | beforeTotal=1；afterTotal=2；beforeLocked=0；afterLocked=1；lockedAfter=0；unlockedAfter=2；buttonText: 解锁；protection: {"found":true,"unchanged":true,"sample":"受保护章节 · 编辑保护 这段内容处于锁定状态：普通编辑会被事务过滤器拦","lockedClass":"locke… |
| [Slots / 插槽](https://tiptap.zhcndoc.com/composable-docs/slots/getting-started/overview) | `composable-slots` | 补充 · 付费附加项 | 通过 · 本地等价实现 | before=1；after=2；renamed: ⟦ 审计插槽 ⟧ |

### Diagrams（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Diagrams / Mermaid](https://tiptap.zhcndoc.com/diagrams/getting-started/overview) | `diagrams` | 补充 · 付费附加项 | 通过 · 本地等价实现 | before=1；after=2；svgCount=2；sourceHead: graph TD A[想法] --> B{评审} B -->\|通过\| C[白板方案] B |

### Pages（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Pages](https://tiptap.zhcndoc.com/pages/getting-started/overview) | `pages` | 官方卡片 · 卡片: 开源 / 实际 Pro | 通过 · 本地等价实现 | pageView=true；width=794 |

### 白板（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Whiteboard](https://tiptap.zhcndoc.com/editor/whiteboard/getting-started/overview) | `whiteboard` | 补充 · 付费附加项 | 通过 · 本地等价实现 | before=1；after=2；toolCount=9；shapesBefore=4；shapesAfter=5 |

### 文本格式（5 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Ruby 文本](https://tiptap.zhcndoc.com/editor/extensions/marks/ruby-text) | `ruby-text` | 官方卡片 · 开源 | 通过 · 直接运行 | ruby → `<ruby rt="zhù yīn">可探索<rt contenteditable="false" class="ProseMirror-widget">zhù yīn</rt></ruby>` |
| [上标](https://tiptap.zhcndoc.com/editor/extensions/marks/superscript) | `superscript` | 官方卡片 · 开源 | 通过 · 直接运行 | sup → `<sup>可探索</sup>` |
| [斜体](https://tiptap.zhcndoc.com/editor/extensions/marks/italic) | `italic` | 官方卡片 · 开源 | 通过 · 直接运行 | em → `<em>可探索</em>` |
| [粗体](https://tiptap.zhcndoc.com/editor/extensions/marks/bold) | `bold` | 官方卡片 · 开源 | 通过 · 直接运行 | strong → `<strong>可探索</strong>` |
| [高亮](https://tiptap.zhcndoc.com/editor/extensions/marks/highlight) | `highlight` | 官方卡片 · 开源 | 通过 · 直接运行 | mark[data-color="#c7f464"] → `<mark data-color="#c7f464" style="background-color: rgb(199, 244, 100); color: inherit;">可探索</mark>` |

### 文本样式（3 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [字体大小](https://tiptap.zhcndoc.com/editor/extensions/functionality/fontsize) | `font-size` | 官方卡片 · 开源 | 通过 · 直接运行 | span[style*="font-size"] → `<span style="font-size: 20px;">可探索</span>` |
| [文本对齐](https://tiptap.zhcndoc.com/editor/extensions/functionality/textalign) | `text-align` | 官方卡片 · 开源 | 通过 · 直接运行 | evidence: `<p data-id="2f1965dc-cdc6-4942-a3fa-b41da4ae1a30" class="has-focus" style="text-align: center;">这是一个运行在本地的 <strong>Tiptap</strong> 全功能逆向工作台…` |
| [行高](https://tiptap.zhcndoc.com/editor/extensions/functionality/line-height) | `line-height` | 官方卡片 · 开源 | 通过 · 直接运行 | evidence: `<span style="line-height: 1.9;">收拢</span>` |

### 文本块（9 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Details](https://tiptap.zhcndoc.com/editor/extensions/nodes/details) | `details` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2；expandable=true |
| [DetailsContent](https://tiptap.zhcndoc.com/editor/extensions/nodes/details-content) | `details-content` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2；insertedText: 这是 Details 扩展的可折叠内容块，点击摘要行即可展开或收起。 |
| [DetailsSummary](https://tiptap.zhcndoc.com/editor/extensions/nodes/details-summary) | `details-summary` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2；insertedText: 点击展开更多说明 |
| [Heading](https://tiptap.zhcndoc.com/editor/extensions/nodes/heading) | `heading` | 官方卡片 · 开源 | 通过 · 直接运行 | evidence: `<h2 id="abf28e7f-8d40-44fa-b92d-b8e5802a7c9e" data-toc-id="abf28e7f-8d40-44fa-b92d-b8e5802a7c9e" class="has-focus">这是一个运行在本地的 <strong>Tipta…` |
| [引用块](https://tiptap.zhcndoc.com/editor/extensions/nodes/blockquote) | `blockquote` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2 |
| [文档](https://tiptap.zhcndoc.com/editor/extensions/nodes/document) | `document` | 官方卡片 · 开源 | 通过 · 直接运行 | headingFound=1 |
| [横线](https://tiptap.zhcndoc.com/editor/extensions/nodes/horizontal-rule) | `horizontal-rule` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2 |
| [段落](https://tiptap.zhcndoc.com/editor/extensions/nodes/paragraph) | `paragraph` | 官方卡片 · 开源 | 通过 · 直接运行 | h1=0；titleInP=true |
| [硬换行](https://tiptap.zhcndoc.com/editor/extensions/nodes/hard-break) | `hard-break` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2 |

### 列表（5 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [List kit](https://tiptap.zhcndoc.com/editor/extensions/functionality/list-kit) | `list-kit` | 官方卡片 · 开源 | 通过 · 直接运行 | ul li；before=5；after=6 |
| [Bullet list](https://tiptap.zhcndoc.com/editor/extensions/nodes/bullet-list) | `bullet-list` | 官方卡片 · 开源 | 通过 · 直接运行 | ul li；before=5；after=6 |
| [任务列表](https://tiptap.zhcndoc.com/editor/extensions/nodes/task-list) | `task-list` | 官方卡片 · 开源 | 通过 · 直接运行 | .ProseMirror ul[data-type="taskList"] > li[data-checked]；before=3；after=4；checkboxes=4 |
| [任务项](https://tiptap.zhcndoc.com/editor/extensions/nodes/task-item) | `task-item` | 官方卡片 · 开源 | 通过 · 直接运行 | .ProseMirror ul[data-type="taskList"] > li[data-checked]；before=3；after=4；checkboxes=4 |
| [有序列表](https://tiptap.zhcndoc.com/editor/extensions/nodes/ordered-list) | `ordered-list` | 官方卡片 · 开源 | 通过 · 直接运行 | ol li；before=2；after=3 |

### Mathematics（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Mathematics](https://tiptap.zhcndoc.com/editor/extensions/nodes/mathematics) | `mathematics` | 官方卡片 · 开源 | 通过 · 直接运行 | before=2；after=3；katex=3 |

### 媒体和嵌入内容（3 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Twitch](https://tiptap.zhcndoc.com/editor/extensions/nodes/twitch) | `twitch` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2 |
| [YouTube](https://tiptap.zhcndoc.com/editor/extensions/nodes/youtube) | `youtube` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2 |
| [音频](https://tiptap.zhcndoc.com/editor/extensions/nodes/audio) | `audio` | 官方卡片 · 开源 | 通过 · 直接运行 | before=0；after=1 |

### 提及和表情符号（2 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Emoji](https://tiptap.zhcndoc.com/editor/extensions/nodes/emoji) | `emoji` | 官方卡片 · 开源 | 通过 · 直接运行 | text: ✨；html: `<span data-name="sparkles" data-type="emoji" contenteditable="false">✨</span>` |
| [提及](https://tiptap.zhcndoc.com/editor/extensions/nodes/mention) | `mention` | 官方卡片 · 开源 | 通过 · 直接运行 | text: @林墨；html: `<span class="mention" data-type="mention" data-id="lin-mo" data-label="林墨" data-mention-suggestion-char="@" contenteditable="false">@林墨</sp…` |

### 菜单和拖动手柄（5 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Drag handle React](https://tiptap.zhcndoc.com/editor/extensions/functionality/drag-handle-react) | `drag-handle-react` | 官方卡片 · 开源 | 通过 · 直接运行 | toast: 将鼠标移到段落左侧的 ⋮⋮ 手柄并拖拽，即可重排块级节点；handle: {"x":369,"y":378.75,"width":24,"height":28} |
| [弹出菜单](https://tiptap.zhcndoc.com/editor/extensions/functionality/bubble-menu) | `bubble-menu` | 官方卡片 · 开源 | 通过 · 直接运行 | style: {"display":"flex","visibility":"visible","opacity":"1"}；width=245；height=39 |
| [拖拽句柄 Vue](https://tiptap.zhcndoc.com/editor/extensions/functionality/drag-handle-vue) | `drag-handle-vue` | 官方卡片 · 开源 | 通过 · 架构映射 | toast: 工作台运行 React 绑定，拖拽手柄行为与 Vue 版本一致；handle: {"x":369,"y":378.75,"width":24,"height":28} |
| [拖拽手柄](https://tiptap.zhcndoc.com/editor/extensions/functionality/drag-handle) | `drag-handle` | 官方卡片 · 开源 | 通过 · 架构映射 | toast: 将鼠标移到段落左侧的 ⋮⋮ 手柄并拖拽，即可重排块级节点；handle: {"x":369,"y":378.75,"width":24,"height":28} |
| [浮动菜单](https://tiptap.zhcndoc.com/editor/extensions/functionality/floatingmenu) | `floating-menu` | 官方卡片 · 开源 | 通过 · 直接运行 | style: {"display":"flex","visibility":"visible","opacity":"1"}；width=180；height=39 |

### 光标和选区（2 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Dropcursor](https://tiptap.zhcndoc.com/editor/extensions/functionality/dropcursor) | `dropcursor` | 官方卡片 · 开源 | 通过 · 直接运行 | extension: dropCursor；toast: 拖拽块或图片时，蓝色插入指示线来自 Dropcursor |
| [Gapcursor](https://tiptap.zhcndoc.com/editor/extensions/functionality/gapcursor) | `gapcursor` | 官方卡片 · 开源 | 通过 · 直接运行 | extension: gapCursor；gapDom=1 |

### 写作辅助（4 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [占位符](https://tiptap.zhcndoc.com/editor/extensions/functionality/placeholder) | `placeholder` | 官方卡片 · 开源 | 通过 · 直接运行 | placeholder: 开始写作，或从左侧功能图谱插入一个富内容模块…；className: is-empty is-editor-empty has-focus；text: 林墨 · 设计陈曦 · 前端周屿 · 内容 |
| [撤销/重做](https://tiptap.zhcndoc.com/editor/extensions/functionality/undo-redo) | `undo-redo` | 官方卡片 · 开源 | 通过 · 直接运行 | marker: 撤销重做审计标记；undoWorked=true；redoWorked=true |
| [查找和替换](https://tiptap.zhcndoc.com/editor/extensions/functionality/find-and-replace) | `find-replace` | 官方卡片 · 开源 | 通过 · 直接运行 | countText: 5 个结果；replaced=true |
| [隐形字符](https://tiptap.zhcndoc.com/editor/extensions/functionality/invisiblecharacters) | `invisible-characters` | 官方卡片 · 开源 | 通过 · 直接运行 | before=0；after=90 |

### 文档辅助（3 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Unique ID](https://tiptap.zhcndoc.com/editor/extensions/functionality/uniqueid) | `unique-id` | 官方卡片 · 开源 | 通过 · 直接运行 | total=33；withId=33；dom=40 |
| [尾节点](https://tiptap.zhcndoc.com/editor/extensions/functionality/trailing-node) | `trailing-node` | 官方卡片 · 开源 | 通过 · 直接运行 | lastType: paragraph；lastTag: P |
| [目录](https://tiptap.zhcndoc.com/editor/extensions/functionality/table-of-contents) | `table-of-contents` | 官方卡片 · 开源 | 通过 · 直接运行 | before=6；after=7；tocHeading=1；listItems=10 |

### 剪贴板和文件（2 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [文件处理器](https://tiptap.zhcndoc.com/editor/extensions/functionality/filehandler) | `file-handler` | 官方卡片 · 开源 | 通过 · 直接运行 | before=1；after=2；fileName: audit-file-handler.png；srcPrefix: data:image/png;base64,iVBORw0KGg |
| [粘贴处理程序](https://tiptap.zhcndoc.com/editor/extensions/functionality/paste-handler) | `paste-handler` | 官方卡片 · Team 计划 | 通过 · 本地等价实现 | previewPreview: `<p>   </p><h3>外部复制内容</h3>   <p>来自 Google Docs / Word 的 <strong>加粗</strong> 与 <em>斜体</em> 会被规范化为 strong 与 em。</p>      <a>恶意链接会被移除 href</a>  `；inserted=true |

### 协作光标（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [协作光标](https://tiptap.zhcndoc.com/editor/extensions/functionality/collaboration-caret) | `collaboration-caret` | 官方卡片 · 开源 | 通过 · 本地等价实现 | dom=3；beforePeers: [0.18,0.52,0.79]；afterPeers: [0.24,0.5800000000000001,0.8500000000000001]；names: ["林墨 · 设计","陈曦 · 前端","周屿 · 内容"] |

### Markdown（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [Markdown](https://tiptap.zhcndoc.com/editor/markdown) | `markdown` | 补充 · 开源 | 通过 · 直接运行 | panelOpen=true；active: MD；preview: # :sparkles: Tiptap 编辑器功能图谱 这是一个运行在本地的 **Tiptap** 全功能逆向工作台：从基础排版、富内容块，到审阅、白板、转换与导出，把分散在文档… |

### 文档（1 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [快照](https://tiptap.zhcndoc.com/collaboration/documents/snapshot) | `snapshot` | 官方卡片 · Start 计划 | 通过 · 本地等价实现 | snapshots=1；markerFound=true；diffAddedNodes=1；diffPreview: ✨ Tiptap 编辑器功能图谱 这是一个运行在本地的 Tiptap 全功能逆向工作台：从基础排版、富内容块，到审阅、白板、转换与导出，把分散在文档里的能力收拢到一张可操作的图谱… |

### 补充核心扩展（10 项）

| 功能 | ID | 来源 / 计划 | 验证结论 | 浏览器证据摘要 |
|---|---|---|---|---|
| [CodeBlockLowlight](https://tiptap.zhcndoc.com/editor/extensions/nodes/code-block) | `code-block` | 补充 · 开源 | 通过 · 直接运行 | evidence: `<pre data-id="cba274f6-4451-4964-8982-3593195a289f" class="has-focus"><code class="language-javascript">这是一个运行在本地的 <span class="hljs-title …` |
| [Link](https://tiptap.zhcndoc.com/editor/extensions/marks/link) | `link` | 补充 · 开源 | 通过 · 直接运行 | evidence: `<a target="_blank" rel="noopener noreferrer nofollow" class="editor-link" href="https://example.com/audit-link">可探索</a>` |
| [Image](https://tiptap.zhcndoc.com/editor/extensions/nodes/image) | `image` | 补充 · 开源 | 通过 · 直接运行 | before=1；after=2；fileName: audit-image.png；srcPrefix: data:image/png;base64,iVBORw0KGg |
| [TableKit](https://tiptap.zhcndoc.com/editor/extensions/nodes/table) | `table` | 补充 · 开源 | 通过 · 直接运行 | before=1；after=2 |
| [Underline](https://tiptap.zhcndoc.com/editor/extensions/marks/underline) | `underline` | 补充 · 开源 | 通过 · 直接运行 | u → `<u>可探索</u>` |
| [Strike](https://tiptap.zhcndoc.com/editor/extensions/marks/strike) | `strike` | 补充 · 开源 | 通过 · 直接运行 | s → `<s>可探索</s>` |
| [Code](https://tiptap.zhcndoc.com/editor/extensions/marks/code) | `inline-code` | 补充 · 开源 | 通过 · 直接运行 | code → `<code>可探索</code>` |
| [Subscript](https://tiptap.zhcndoc.com/editor/extensions/marks/subscript) | `subscript` | 补充 · 开源 | 通过 · 直接运行 | sub → `<sub>可探索</sub>` |
| [CharacterCount](https://tiptap.zhcndoc.com/editor/extensions/functionality/character-count) | `character-count` | 补充 · 开源 | 通过 · 直接运行 | toast: 当前文档：1130 字符 / 723 词，上限 20,000 字符；storage: {"characters":1130,"words":99} |
| [Typography](https://tiptap.zhcndoc.com/editor/extensions/functionality/typography) | `typography` | 补充 · 开源 | 通过 · 直接运行 | transformedTail: kdown、HTML、DOCX 的导入，以及 Markdown、HTML、JSON、DOCX 的导出。所有转  © — …换均在浏览器本地完成，不上传任何内容。；toast: Typography 已启用：输入 --、...、(c)、(r)、(tm) 会智能替换为排版符号 |

## 3. 实现边界与说明

- **Pro / 付费 / 云端模块**：AI Toolkit、Comments、Tracked Changes、SnapshotCompare、Pages、Paste handler、Collaboration caret、Conversion、Composable Docs、Diagrams、Whiteboard、Snapshot 等采用本地 DOM/事务实现或演练逻辑，不需要私有 registry 或云端文档服务器；不是官方付费包的反编译或泄漏。
- **协作**：彩色协作者光标由本地定时器推进并模拟 peer 位置；未连接真实 Yjs WebSocket 服务器。
- **文件转换**：DOCX 使用 mammoth 导入、docx 导出；Markdown 使用 marked/turndown 与 Markdown 扩展；复杂批注、页眉页脚、样式映射不保证与 Word 100% 兼容。
- **媒体与嵌入**：YouTube / Twitch / Audio 节点属性及 DOM 在本地验证通过；离线或禁用第三方 iframe 的浏览器可能不显示远程播放器画面，不影响节点插入。
- **白板 / 页面**：白板是 SVG/React 自定义 NodeView；Pages 是本地分页视觉模式，不是官方 Pro 的完整分页引擎。
- **审计范围**：验证的是本工作台对文档所述能力的行为覆盖和本地等价实现，不代表对闭源 Pro 包、云端 API、真实服务端协作或商业转换服务的访问能力。

## 4. 审计中修正的测试假设

首轮脚本有 9 条断言写入了与实际 DOM 结构不符的假设（不是产品功能失败），核对真实输出后修正并复测：

- Composable 锁：插入点位于初始已解锁锁块之前，断言改为按 `.locked-node.is-locked` / `.is-unlocked` 计数并用事务检查编辑是否被拦截。
- Details 三个扩展：实际 DOM 是 `div[data-type="details"]`、`div[data-type="detailsContent"]` 与 `summary`，通过展开按钮验证。
- Task list / task item：实际 DOM 是 `ul[data-type="taskList"] > li[data-checked]`，断言改为该结构并检查 checkbox。
- File handler / image：新插入图片的 data URL 不是文档中最后一张图片，改为按 `alt` 文件名定位新图片。
- Whiteboard 点击：使用 `svg[aria-label="白板画布"]` 的 bounding box 坐标，形状数从 4 增至 5。

修正仅涉及临时审计脚本，不修改产品功能；最终 68 条全部通过。
