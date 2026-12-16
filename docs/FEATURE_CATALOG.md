# Tiptap 功能目录（Feature Catalog）

> 采集日期：2026-12-16。范围、分组顺序、名称和标签以[中文总览页](https://tiptap.zhcndoc.com/editor/extensions/overview)的 49 张卡片为准；安装包、英文名和产品细节用中文详情页及[英文总览页](https://tiptap.dev/docs/editor/extensions/overview)交叉核对。本报告只新增本文件，不修改其他源码。

**计数校验：** AI 1、文档比较 1、页面 1、文本格式 5、文本样式 3、文本块 9、列表 5、代码和数学公式 1、媒体和嵌入内容 3、提及和表情符号 2、菜单和拖动手柄 5、光标和选区 2、写作辅助 4、文档辅助 3、剪贴板和文件 2、实时协作 1、文档 1；合计 **17 组、49 项**。

“实现路线”中的“官方开源”指公共 npm 上的 `@tiptap/*` 包；“本地替代”指原包需要付费订阅、私有 registry 或云端文档服务器，无法凭公开 npm 直接使用，建议自研等价功能。中文名沿用页面标题；页面只给英文标题的，按语义补译中文并在英文列保留官方名。

## 1. 49 项功能（按总览页原分组）


### AI（1 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 客户端 AI 工具包 / Client AI Toolkit | [`/ai/ai-toolkit/client/overview`](https://tiptap.zhcndoc.com/ai/ai-toolkit/client/overview) | 付费附加项、Beta | 为 AI 代理提供在浏览器中直接读取、插入和编辑文档内容的客户端工具集。 | 本地替代 · 自研编辑器 tool-calling；原包 `@tiptap-pro/client-ai-toolkit`（付费附加项、Beta，私有 registry） |

### 文档比较（1 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 快照比较 / SnapshotCompare | [`/collaboration/documents/snapshot-compare`](https://tiptap.zhcndoc.com/collaboration/documents/snapshot-compare) | Team 计划 | 比较两个文档快照，并在视图中高亮两个版本之间的差异。 | 本地替代 · 自研 JSON/步骤 diff + Decoration；原包 `@tiptap-pro/extension-snapshot-compare`（Team 计划、私有 registry + Document Server） |

### 页面（1 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 页面 / Pages | [`/pages/getting-started/overview`](https://tiptap.zhcndoc.com/pages/getting-started/overview) | 开源 | 把编辑器变成带页面格式、页边距、页眉页脚和分页符的分页文档布局。 | 本地替代 · 自研分页布局；原包 `@tiptap-pro/extension-pages`（Pro、私有 registry；总览卡片却标“开源”） |

### 文本格式（5 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| Ruby 注音文本 / Ruby text | [`/editor/extensions/marks/ruby-text`](https://tiptap.zhcndoc.com/editor/extensions/marks/ruby-text) | 开源 | 用 HTML `<ruby>` 为文本添加读音/振假名注释。 | 官方开源 · `@tiptap/extension-ruby-text` |
| 上标 / Superscript | [`/editor/extensions/marks/superscript`](https://tiptap.zhcndoc.com/editor/extensions/marks/superscript) | 开源 | 把文字排在正常行上方，用于指数、序数等记法。 | 官方开源 · `@tiptap/extension-superscript` |
| 斜体 / Italic | [`/editor/extensions/marks/italic`](https://tiptap.zhcndoc.com/editor/extensions/marks/italic) | 开源 | 用倾斜字形强调文本。 | 官方开源 · `@tiptap/extension-italic` |
| 粗体 / Bold | [`/editor/extensions/marks/bold`](https://tiptap.zhcndoc.com/editor/extensions/marks/bold) | 开源 | 用加粗字形突出文本。 | 官方开源 · `@tiptap/extension-bold` |
| 高亮 / Highlight | [`/editor/extensions/marks/highlight`](https://tiptap.zhcndoc.com/editor/extensions/marks/highlight) | 开源 | 给文本添加彩色背景高亮。 | 官方开源 · `@tiptap/extension-highlight` |

### 文本样式（3 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 字体大小 / Font size | [`/editor/extensions/functionality/fontsize`](https://tiptap.zhcndoc.com/editor/extensions/functionality/fontsize) | 开源 | 通过 TextStyle 标记以内联样式设置文字字号。 | 官方开源 · `@tiptap/extension-text-style`（FontSize） |
| 文本对齐 / Text align | [`/editor/extensions/functionality/textalign`](https://tiptap.zhcndoc.com/editor/extensions/functionality/textalign) | 开源 | 设置段落、标题等块内容的左对齐、居中或右对齐。 | 官方开源 · `@tiptap/extension-text-align` |
| 行高 / Line height | [`/editor/extensions/functionality/line-height`](https://tiptap.zhcndoc.com/editor/extensions/functionality/line-height) | 开源 | 通过 TextStyle 扩展设置文本行高。 | 官方开源 · `@tiptap/extension-text-style`（LineHeight） |

### 文本块（9 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 折叠详情 / Details | [`/editor/extensions/nodes/details`](https://tiptap.zhcndoc.com/editor/extensions/nodes/details) | 开源 | 用 `<details>` 节点在内容中创建可展开/折叠的区域。 | 官方开源 · `@tiptap/extension-details` |
| 详情内容 / DetailsContent | [`/editor/extensions/nodes/details-content`](https://tiptap.zhcndoc.com/editor/extensions/nodes/details-content) | 开源 | 承载 Details 节点内部可折叠的内容。 | 官方开源 · `@tiptap/extension-details`（DetailsContent） |
| 详情摘要 / DetailsSummary | [`/editor/extensions/nodes/details-summary`](https://tiptap.zhcndoc.com/editor/extensions/nodes/details-summary) | 开源 | 为 Details 节点提供可见、可点击的摘要标题。 | 官方开源 · `@tiptap/extension-details`（DetailsSummary） |
| 标题 / Heading | [`/editor/extensions/nodes/heading`](https://tiptap.zhcndoc.com/editor/extensions/nodes/heading) | 开源 | 用 1–6 级标题组织文档结构。 | 官方开源 · `@tiptap/extension-heading` |
| 引用块 / Blockquote | [`/editor/extensions/nodes/blockquote`](https://tiptap.zhcndoc.com/editor/extensions/nodes/blockquote) | 开源 | 把内容标记为引用段落块。 | 官方开源 · `@tiptap/extension-blockquote` |
| 文档 / Document | [`/editor/extensions/nodes/document`](https://tiptap.zhcndoc.com/editor/extensions/nodes/document) | 开源 | 定义编辑器的根文档节点及其内容结构。 | 官方开源 · `@tiptap/extension-document` |
| 横线 / Horizontal rule | [`/editor/extensions/nodes/horizontal-rule`](https://tiptap.zhcndoc.com/editor/extensions/nodes/horizontal-rule) | 开源 | 在文档中插入水平分隔线。 | 官方开源 · `@tiptap/extension-horizontal-rule` |
| 段落 / Paragraph | [`/editor/extensions/nodes/paragraph`](https://tiptap.zhcndoc.com/editor/extensions/nodes/paragraph) | 开源 | 定义最基础的正文段落节点。 | 官方开源 · `@tiptap/extension-paragraph` |
| 硬换行 / Hard break | [`/editor/extensions/nodes/hard-break`](https://tiptap.zhcndoc.com/editor/extensions/nodes/hard-break) | 开源 | 在块内插入强制换行。 | 官方开源 · `@tiptap/extension-hard-break` |

### 列表（5 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 列表套件 / List kit | [`/editor/extensions/functionality/list-kit`](https://tiptap.zhcndoc.com/editor/extensions/functionality/list-kit) | 开源 | 把常用列表扩展打包注册的套件。 | 官方开源 · `@tiptap/extension-list`（ListKit） |
| 无序列表 / Bullet list | [`/editor/extensions/nodes/bullet-list`](https://tiptap.zhcndoc.com/editor/extensions/nodes/bullet-list) | 开源 | 创建带项目符号的列表。 | 官方开源 · `@tiptap/extension-list`（BulletList） |
| 任务列表 / Task list | [`/editor/extensions/nodes/task-list`](https://tiptap.zhcndoc.com/editor/extensions/nodes/task-list) | 开源 | 为待办项提供可勾选的任务列表容器。 | 官方开源 · `@tiptap/extension-list`（TaskList） |
| 任务项 / Task item | [`/editor/extensions/nodes/task-item`](https://tiptap.zhcndoc.com/editor/extensions/nodes/task-item) | 开源 | 表示任务列表中可勾选的单个条目。 | 官方开源 · `@tiptap/extension-list`（TaskItem） |
| 有序列表 / Ordered list | [`/editor/extensions/nodes/ordered-list`](https://tiptap.zhcndoc.com/editor/extensions/nodes/ordered-list) | 开源 | 创建带数字编号的列表。 | 官方开源 · `@tiptap/extension-list`（OrderedList） |

### 代码和数学公式（1 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 数学公式 / Mathematics | [`/editor/extensions/nodes/mathematics`](https://tiptap.zhcndoc.com/editor/extensions/nodes/mathematics) | 开源 | 用 LaTeX 编写数学公式，并由 KaTeX 渲染为行内或块级公式。 | 官方开源 · `@tiptap/extension-mathematics` + `katex` |

### 媒体和嵌入内容（3 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| Twitch / Twitch | [`/editor/extensions/nodes/twitch`](https://tiptap.zhcndoc.com/editor/extensions/nodes/twitch) | 开源 | 将 Twitch 视频嵌入文档。 | 官方开源 · `@tiptap/extension-twitch` |
| YouTube / YouTube | [`/editor/extensions/nodes/youtube`](https://tiptap.zhcndoc.com/editor/extensions/nodes/youtube) | 开源 | 将 YouTube 视频嵌入文档。 | 官方开源 · `@tiptap/extension-youtube` |
| 音频 / Audio | [`/editor/extensions/nodes/audio`](https://tiptap.zhcndoc.com/editor/extensions/nodes/audio) | 开源 | 在文档中嵌入并播放音频文件。 | 官方开源 · `@tiptap/extension-audio` |

### 提及和表情符号（2 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 表情符号 / Emoji | [`/editor/extensions/nodes/emoji`](https://tiptap.zhcndoc.com/editor/extensions/nodes/emoji) | 开源 | 把 emoji 作为行内节点渲染，不支持时可回退到图片。 | 官方开源 · `@tiptap/extension-emoji` |
| 提及 / Mention | [`/editor/extensions/nodes/mention`](https://tiptap.zhcndoc.com/editor/extensions/nodes/mention) | 开源 | 通过建议弹窗选择用户并插入可控渲染的提及节点。 | 官方开源 · `@tiptap/extension-mention` + `@tiptap/suggestion` |

### 菜单和拖动手柄（5 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| React 拖拽手柄 / Drag handle React | [`/editor/extensions/functionality/drag-handle-react`](https://tiptap.zhcndoc.com/editor/extensions/functionality/drag-handle-react) | 开源 | React 封装的节点拖拽手柄。 | 官方开源 · `@tiptap/extension-drag-handle-react` |
| 弹出菜单 / Bubble menu | [`/editor/extensions/functionality/bubble-menu`](https://tiptap.zhcndoc.com/editor/extensions/functionality/bubble-menu) | 开源 | 在选中文本上方弹出内联工具栏。 | 官方开源 · `@tiptap/extension-bubble-menu` |
| Vue 拖拽手柄 / Drag handle Vue | [`/editor/extensions/functionality/drag-handle-vue`](https://tiptap.zhcndoc.com/editor/extensions/functionality/drag-handle-vue) | 开源 | Vue 3 封装的节点拖拽手柄。 | 官方开源 · `@tiptap/extension-drag-handle-vue-3` |
| 拖拽手柄 / Drag handle | [`/editor/extensions/functionality/drag-handle`](https://tiptap.zhcndoc.com/editor/extensions/functionality/drag-handle) | 开源 | 在编辑器中显示可拖动块节点的句柄。 | 官方开源 · `@tiptap/extension-drag-handle` |
| 浮动菜单 / Floating menu | [`/editor/extensions/functionality/floatingmenu`](https://tiptap.zhcndoc.com/editor/extensions/functionality/floatingmenu) | 开源 | 在空段落或当前选区附近自动弹出工具栏。 | 官方开源 · `@tiptap/extension-floating-menu` + `@floating-ui/dom` |

### 光标和选区（2 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 拖放光标 / Dropcursor | [`/editor/extensions/functionality/dropcursor`](https://tiptap.zhcndoc.com/editor/extensions/functionality/dropcursor) | 开源 | 拖动内容时标出可放置的位置。 | 官方开源 · `@tiptap/extensions`（Dropcursor） |
| 间隙光标 / Gapcursor | [`/editor/extensions/functionality/gapcursor`](https://tiptap.zhcndoc.com/editor/extensions/functionality/gapcursor) | 开源 | 让光标可落在相邻块或隔离节点之间的空隙处。 | 官方开源 · `@tiptap/extensions`（Gapcursor） |

### 写作辅助（4 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 占位符 / Placeholder | [`/editor/extensions/functionality/placeholder`](https://tiptap.zhcndoc.com/editor/extensions/functionality/placeholder) | 开源 | 为空文档或空节点显示占位提示文本。 | 官方开源 · `@tiptap/extensions`（Placeholder） |
| 撤销/重做 / Undo and redo | [`/editor/extensions/functionality/undo-redo`](https://tiptap.zhcndoc.com/editor/extensions/functionality/undo-redo) | 开源 | 维护编辑历史并提供撤销、重做命令。 | 官方开源 · `@tiptap/extensions`（UndoRedo） |
| 查找和替换 / Find and replace | [`/editor/extensions/functionality/find-and-replace`](https://tiptap.zhcndoc.com/editor/extensions/functionality/find-and-replace) | 开源 | 在文档中搜索、高亮、逐个导航并替换文本。 | 官方开源 · `@tiptap/extension-find-and-replace` |
| 隐形字符 / Invisible characters | [`/editor/extensions/functionality/invisiblecharacters`](https://tiptap.zhcndoc.com/editor/extensions/functionality/invisiblecharacters) | 开源 | 切换显示空格、硬换行和段落标记等不可见字符。 | 官方开源 · `@tiptap/extension-invisible-characters` |

### 文档辅助（3 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 唯一 ID / Unique ID | [`/editor/extensions/functionality/uniqueid`](https://tiptap.zhcndoc.com/editor/extensions/functionality/uniqueid) | 开源 | 为节点分配并跟踪稳定唯一 ID。 | 官方开源 · `@tiptap/extension-unique-id` |
| 尾节点 / Trailing node | [`/editor/extensions/functionality/trailing-node`](https://tiptap.zhcndoc.com/editor/extensions/functionality/trailing-node) | 开源 | 在最后一个块节点之后自动补一个节点，便于继续输入。 | 官方开源 · `@tiptap/extensions`（TrailingNode） |
| 目录 / Table of contents | [`/editor/extensions/functionality/table-of-contents`](https://tiptap.zhcndoc.com/editor/extensions/functionality/table-of-contents) | 开源 | 根据标题生成带锚点、可点击跳转的目录。 | 官方开源 · `@tiptap/extension-table-of-contents` |

### 剪贴板和文件（2 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 文件处理器 / File handler | [`/editor/extensions/functionality/filehandler`](https://tiptap.zhcndoc.com/editor/extensions/functionality/filehandler) | 开源 | 处理拖入、粘贴或选择的文件，并将其插入编辑器。 | 官方开源 · `@tiptap/extension-file-handler` |
| 粘贴处理程序 / Paste handler | [`/editor/extensions/functionality/paste-handler`](https://tiptap.zhcndoc.com/editor/extensions/functionality/paste-handler) | Team 计划 | 清理并规范化来自 Excel、Word、Google Docs 等外部来源的粘贴 HTML。 | 本地替代 · 自写 `transformPastedHTML`/粘贴规则；原包 `@tiptap-pro/extension-paste-handler`（Team 计划、私有 registry） |

### 实时协作（1 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 协作光标 / Collaboration caret | [`/editor/extensions/functionality/collaboration-caret`](https://tiptap.zhcndoc.com/editor/extensions/functionality/collaboration-caret) | 开源 | 显示其他协作者的光标、选区和姓名标签。 | 官方开源 · `@tiptap/extension-collaboration-caret` + Yjs Provider |

### 文档（1 项）

| 名称（中文 / English） | 文档 URL | 标签 | 一句话描述 | 实现路线 |
| --- | --- | --- | --- | --- |
| 快照 / Snapshot | [`/collaboration/documents/snapshot`](https://tiptap.zhcndoc.com/collaboration/documents/snapshot) | Start 计划 | 手动或定时保存文档版本历史，并恢复到指定版本。 | 本地替代 · 自存 JSON/Yjs 版本；原包 `@tiptap-pro/extension-snapshot`（Start 计划、私有 registry + Document Server） |

## 2. 侧边栏 / 产品模块（49 项之外）

这些是 Tiptap Pro 产品线或独立模块，多数不属于上面的 49 张扩展卡片。其中 **Markdown 核心扩展是开源包**，其余绝大多数需要私有 registry、付费计划或云端文档服务。请求中的 Markdown 出现了两次，下表合并为一行。

| 模块 | 中文文档 | 访问条件与包 | 行为与界面 | 命令、存储与限制 |
| --- | --- | --- | --- | --- |
| Review / Comments（审阅与评论） | [概览](https://tiptap.zhcndoc.com/comments/getting-started/overview)、[安装](https://tiptap.zhcndoc.com/comments/getting-started/install)、[命令](https://tiptap.zhcndoc.com/comments/integrate/editor-commands) | Start 计划；私有 registry + Document Server；`@tiptap-pro/extension-comments`（`CommentsKit`）+ `TiptapCollabProvider` | 线程式评论，可锚定文本、节点或节点范围；支持行内、文档、侧边栏视图、富文本、解决/重开、编辑/删除、重叠评论、离线评论和 @提及。评论侧栏和样式由应用自建或自定义。 | 命令：`setThread`、`removeThread`、`updateThread`、`selectThread`、`unselectThread`、`resolveThread`、`unresolveThread`、`createComment`、`updateComment`、`removeComment`。存储：线程随 Yjs/文档服务器持久化，需协作 provider；REST API 与 Webhook 可做外部读写。限制：Start 权限、私有包和文档服务是前提。 |
| Tracked changes（修订/建议模式） | [概览](https://tiptap.zhcndoc.com/tracked-changes/getting-started/overview)、[安装](https://tiptap.zhcndoc.com/tracked-changes/getting-started/install)、[命令](https://tiptap.zhcndoc.com/tracked-changes/api-reference/commands) | 单独付费附加项（不在任何套餐内）；私有 registry；`@tiptap-pro/extension-tracked-changes` | 建议模式，覆盖 8 类变更：插入、删除、替换、mark 属性变更、节点属性变更、块拆分、列表缩进（sink）、列表减少缩进（lift）；支持逐条/批量/范围/按用户接受或拒绝、嵌套建议、表格、原子节点、评论集成及 Yjs。建议样式和接受/拒绝 UI 由应用提供。 | 命令：`enableTrackedChanges`、`disableTrackedChanges`、`toggleTrackedChanges`、`setTrackedChangesUser`、`acceptSuggestion`、`rejectSuggestion`、`acceptAllSuggestions`、`rejectAllSuggestions`。存储：建议标记携带创建者、时间与 ID 写入文档，可随 Yjs 同步。限制：Yjs 模式下 `nodeTypeChangeTypes` 必须为空数组，否则初始化报错。 |
| Compare（文档比较） | [概览](https://tiptap.zhcndoc.com/compare/getting-started/overview)、[比较文档](https://tiptap.zhcndoc.com/compare/guides/compare-documents)、[命令](https://tiptap.zhcndoc.com/compare/api-reference/commands) | 付费附加项（联系销售）；私有 registry；`@tiptap-pro/compare`；headless，可在客户端或服务端运行 | 比较 JSON 文档、片段、步骤或版本，把差异显示为建议；提供无头比较器，不强制打开编辑器。`Compare` 扩展只负责展示，`.diff-suggestion*` 等差异样式由应用定义；无内置比较 UI。 | 命令：`compareDocuments`、`compareFragments`、`compareSteps`、`compareVersions`、`displayChangeset`、`displayChangesetAsTrackedChanges`、`setDiffSuggestions`、`acceptDiffSuggestion`、`rejectDiffSuggestion`、`acceptAllDiffSuggestions`、`rejectAllDiffSuggestions`。存储：比较器接收调用方提供的文档，不提供版本库；显示状态位于编辑器插件/事务内。限制：私有包；SnapshotCompare 是前代产品，Compare 是后续方案。 |
| Conversion（格式转换） | [概览](https://tiptap.zhcndoc.com/conversion/getting-started/overview)、[安装](https://tiptap.zhcndoc.com/conversion/getting-started/install)、[导入 DOCX](https://tiptap.zhcndoc.com/conversion/import/docx/editor-extension)、[导出 DOCX](https://tiptap.zhcndoc.com/conversion/export/docx/editor-extension) | Pro 套件（包含于订阅）；私有 registry；多数编辑器命令/API 需要 JWT；`@tiptap-pro/extension-convert-kit`、`extension-import-docx`、`extension-export-docx` / `-pdf` / `-odt` / `-epub` / `-markdown`。DOCX 导出扩展可纯客户端运行，无需 token。 | 导入 DOCX、Markdown；导出 DOCX、PDF、ODT、EPUB、Markdown 及旧版 DOC。提供编辑器扩展和 REST API 两条路径；转换同步执行，不承担渲染、OCR 或异步队列。 | 命令/API：`importDocx`、`exportDocx`；`ConvertKit` 注册 DOCX 感知 schema，页眉页脚/分页符依赖 Pages，分页表格依赖 `PagesTableKit`；schema 覆盖决定哪些内容可渲染。旧 `extension-import` / `extension-export` 已弃用，文档称将于 2026 年停止服务。存储：文件返回给调用方，转换服务无内置文档存储；限制：私有包、转换服务凭据（除 DOCX 导出扩展），不能自动转换任意自定义 schema。 |
| Composable Docs（Slots / Variables / Content Protection） | [Slots](https://tiptap.zhcndoc.com/composable-docs/slots/getting-started/overview)、[Variables](https://tiptap.zhcndoc.com/composable-docs/variables/getting-started/overview)、[Content Protection](https://tiptap.zhcndoc.com/composable-docs/content-protection/getting-started/overview)、[添加 Slots](https://tiptap.zhcndoc.com/composable-docs/slots/guides/add-slots) | Pilot（联系销售）；私有 registry；`@tiptap-pro/extension-slot`、`@tiptap-pro/extension-variable`、`@tiptap-pro/extension-content-protection`；纯客户端 | Slots 为内联或块级可编辑字段，带边界/校验约束；Variables 将动态值引用绑定到 slots，值由宿主应用提供；Content Protection 按节点、mark、属性限制读/写。应用负责 slot 表单、变量管理和保护状态 UI。 | Slot 命令：`insertSlot`、`wrapInSlot`、`fillSlot`、`clearSlot`、`dissolveSlot`、`removeSlot`；输入 `{{{` 可创建内联 slot、`[[[` 可创建块级 slot（分隔符可配置）；保护命令：`setContentProtectionPolicy`。存储：文档保存 slot/变量引用，变量值归应用；策略仅本地保存。限制：变量和内容保护没有服务端 API，没有跨客户端运行时值同步；协作传入的更新不受本地策略拦截。 |
| Diagrams（图表与流程图） | [概览](https://tiptap.zhcndoc.com/diagrams/getting-started/overview)、[命令](https://tiptap.zhcndoc.com/diagrams/api-reference/commands) | Alpha/Pilot；私有 registry；`@tiptap-pro/extension-diagrams` | 节点 `chart` 与 `flowDiagram`；保存图表数据/规格或 Mermaid、draw.io、BPMN 源码，不保存静态图片；ECharts 与 Mermaid 在沙箱 iframe/worker 中渲染；空段落输入 `:::` 触发快捷输入；可从表格或数据源建图并关联网格数据。工具栏和容器由应用提供。 | 命令：`insertChart`、`insertChartFrom`、`insertDiagramInput`、`insertFlowDiagram`、`updateChartSpec`、`updateChartData`、`updateFlowDiagram`、`convertChartToImage`、`convertCodeBlockToChart`；通过 `editor.storage.diagrams` 读取图源。存储：图源和数据在 Tiptap 节点中。限制：alpha API 可能变化；图示代码不在应用主页面执行。 |
| Whiteboard（白板） | [概览](https://tiptap.zhcndoc.com/editor/whiteboard/getting-started/overview)、[命令](https://tiptap.zhcndoc.com/editor/whiteboard/api-reference/commands) | Pilot；私有 registry；`@tiptap-pro/extension-whiteboard`；要求所有 `@tiptap/*` 统一为 3.22.5 或更高；协作需另引 `@tiptap-pro/extension-whiteboard/collaboration` | `WhiteboardKit` 把编辑器变成顶层 `board` 文档；便签、几何形状、可编辑文本、箭头、墨迹、frame、doc frame、图片都是节点；应用提供画布 stage 与工具栏，并管理 `{x, y, zoom}` 相机；doc frame 引用独立文档。 | 命令：`insertShape`、`updateShape`、`moveShapes`、`duplicateShapes`、`insertConnectedShape`、`deleteShapes`、`frameShapes` 等；`attachStage` 与 `toCssTransform` 用于舞台和坐标变换。存储：board 本身是 Tiptap JSON/Yjs 文档。限制：不要使用常规 `Document` 或 StarterKit 文档 schema；pilot 权限。 |
| Markdown（核心扩展） | [Markdown](https://tiptap.zhcndoc.com/editor/markdown)、[安装](https://tiptap.zhcndoc.com/editor/markdown/getting-started/installation)、[基本用法](https://tiptap.zhcndoc.com/editor/markdown/getting-started/basic-usage) | 开源公共 npm；`@tiptap/markdown`；Beta | 双向 Markdown：基于 MarkedJS lexer 解析 Markdown 为 Tiptap JSON，并从 JSON 序列化回 Markdown；支持自定义 tokenizer 和内嵌 HTML；没有专用 UI。 | API：`editor.markdown.parse()` / `.serialize()`；编辑器 `contentType: 'markdown'`，`setContent`、`insertContent`、`insertContentAt` 支持 Markdown 字符串；`Markdown.configure({ indentation, marked, markedOptions })`。存储：常规 Tiptap JSON。限制：Markdown 评论不支持，表格单元格只能包含一个子节点，仍属早期版本；Conversion 的 Markdown 导入/导出是独立的付费服务。 |

来源补充：[英文总览](https://tiptap.dev/docs/editor/extensions/overview)与英文 Markdown 手册（[https://tiptap.dev/docs/editor/markdown](https://tiptap.dev/docs/editor/markdown)）用于核对英文名与 API；中文页面缺少细节时采用英文页的描述。

## 3. 侧边栏分类 → 本报告模块的映射

| 侧边栏分类 | 对应章节 / 模块 | 说明 |
| --- | --- | --- |
| AI | 第 1 节“AI”（Client AI Toolkit） | 中文 49 项页的 AI 组只有 Client AI Toolkit；英文总览的 AI 分类范围更大，不纳入本清单。 |
| 审阅 | 第 2 节 Review / Comments、Tracked changes | 评论线程 + 修订建议两条工作流。 |
| Compare | 第 2 节 Compare；另见第 1 节 SnapshotCompare | Compare 是无头比较产品；SnapshotCompare 是前代快照比较扩展，仍维护。 |
| Conversion | 第 2 节 Conversion | DOCX/Markdown 等导入导出，与核心 Markdown 扩展不是同一功能。 |
| Composable Docs | 第 2 节 Composable Docs | Slots、Variables、Content Protection 三件套。 |
| Diagrams | 第 2 节 Diagrams | 图表/流程图节点。 |
| Pages | 第 1 节“页面” | 同时是 Pro 分页产品；标签冲突见第 4、5 节。 |
| 白板 | 第 2 节 Whiteboard | 独立的白板文档类型。 |
| 文本格式 | 第 1 节“文本格式”（5 项） | Ruby 文本、上标、斜体、粗体、高亮。 |
| 文本样式 | 第 1 节“文本样式”（3 项） | 字体大小、文本对齐、行高。 |
| 文本块 | 第 1 节“文本块”（9 项） | Details 三节点、标题、引用块、文档、横线、段落、硬换行。 |
| 列表 | 第 1 节“列表”（5 项） | List kit、无序列表、任务列表、任务项、有序列表。 |
| Mathematics | 第 1 节“代码和数学公式”（1 项） | Mathematics 公式节点。 |
| 媒体和嵌入内容 | 第 1 节“媒体和嵌入内容”（3 项） | Twitch、YouTube、音频。 |
| 提及和表情符号 | 第 1 节“提及和表情符号”（2 项） | Emoji 与 Mention。 |
| 菜单和拖动手柄 | 第 1 节“菜单和拖动手柄”（5 项） | Bubble menu、Floating menu 与 React/Vue/框架无关三种 Drag handle。 |
| 光标和选区 | 第 1 节“光标和选区”（2 项） | Dropcursor、Gapcursor。 |
| 写作辅助 | 第 1 节“写作辅助”（4 项） | Placeholder、Undo/redo、Find and replace、Invisible characters。 |
| 文档辅助 | 第 1 节“文档辅助”（3 项） | Unique ID、Trailing node、Table of contents。 |
| 剪贴板和文件 | 第 1 节“剪贴板和文件”（2 项） | 剪贴板与文件相关扩展。 |
| 协作光标 | 第 1 节“实时协作”（1 项） | Collaboration caret，搭配 Yjs 协作 provider。 |
| Markdown | 第 2 节 Markdown（核心）；Conversion 的 Markdown 导入/导出 | 核心 `@tiptap/markdown` 开源 Beta；服务端格式转换归 Conversion。 |

## 4. 付费、私有 registry 与云端限制

按中文总览页卡片标签，非“开源”标签有 4 项：Client AI Toolkit、SnapshotCompare、Paste handler、Snapshot。另有 Pages 卡片标“开源”，但[详情页](https://tiptap.zhcndoc.com/pages/getting-started/overview)明确列为 Pro、要求私有 registry，实际也属于受限项。故 49 项中按实际权限 **44 项是公共开源扩展，5 项需要本地替代**；下表另列需要 Pro 许可的侧边栏模块。

| 功能 / 模块 | 官方包 | 订阅 / 许可 | 云端或服务依赖 | 无法无凭据本地安装的原因 |
| --- | --- | --- | --- | --- |
| Client AI Toolkit | `@tiptap-pro/client-ai-toolkit` | 付费附加项，Beta | 客户端执行，不强制云服务 | 包仅在付费私有 registry；需 Tiptap 3.12+；无法从公共 npm 安装或获得授权。 |
| SnapshotCompare | `@tiptap-pro/extension-snapshot-compare` | Team 计划 | Document Server + `TiptapCollabProvider` | 私有包，且比较依赖协作文档与用户身份。 |
| Pages | `@tiptap-pro/extension-pages`、`extension-convert-kit`、`extension-pages-tablekit` | Pro | 分页渲染可在客户端；导出等常与 Conversion 配套 | 私有 registry；总览卡片的“开源”标记与详情/英文站冲突。 |
| Paste handler | `@tiptap-pro/extension-paste-handler` | Team 计划 | 纯客户端扩展 | 私有 registry。 |
| Snapshot（快照） | `@tiptap-pro/extension-snapshot`、`@hocuspocus/transformer` | Start 计划 | Document Server + 协作 provider | 私有 registry；快照依赖文档服务。 |
| Comments | `@tiptap-pro/extension-comments`（`CommentsKit`） | Start 计划 | Document Server/Tiptap Cloud；需 `TiptapCollabProvider`；REST API/Webhook 需对应云凭据 | 私有包 + 云端文档服务。 |
| Tracked changes | `@tiptap-pro/extension-tracked-changes` | 单独付费附加项（不含于任何套餐） | Yjs 可选；基础修订可在本地编辑器运行 | 仅付费附加项和私有 registry。 |
| Compare | `@tiptap-pro/compare` | 付费附加项，需联系销售 | 比较器为 headless，客户端/服务端部署均可 | 私有包，另需附加项授权。 |
| Conversion | `@tiptap-pro/extension-convert-kit` 及导入/导出包 | Pro 套件（随订阅提供） | 多数 API 需 JWT（audience `Convert`）和服务端转换服务；仅 DOCX 导出扩展可无 token 纯客户端使用 | 私有 registry + 转换 API/服务凭据；本地不安装 Conversion 后端。 |
| Composable Docs | `@tiptap-pro/extension-slot`、`extension-variable`、`extension-content-protection` | Pilot，需联系销售 | 纯客户端；变量值由应用提供 | 仅 pilot 私有 registry。 |
| Diagrams | `@tiptap-pro/extension-diagrams` | Alpha/Pilot | 客户端渲染（ECharts/Mermaid 沙箱） | 仅 pilot 私有 registry。 |
| Whiteboard | `@tiptap-pro/extension-whiteboard` | Pilot | 基础画布本地；协作另需 Yjs provider | 仅 pilot 私有 registry。 |

核心 Markdown 不在此受限表中：`@tiptap/markdown` 是公共开源包（Beta）。安装付费扩展通常按[私有扩展指南](https://tiptap.zhcndoc.com/guides/pro-extensions)配置 `.npmrc` 和订阅凭据；本报告没有尝试使用任何私有凭据，也没有执行安装，因此上述可安装性判断来自文档与包名，而不是本地安装验证。

## 5. 数据口径与不确定性

- **计数与来源**：脚本从中文总览页解析出 17 个分组、49 张卡片，分组数量与任务给定值逐项一致。本报告以中文总览页为 49 项范围基准；[英文总览](https://tiptap.dev/docs/editor/extensions/overview)当前包含更多扩展、分类也与中文页不同，因此不能拿英文页替换本清单。标签、计划与 URL 是页面快照（2026-12-16），未来可能变动。
- **Pages 标签冲突**：这是最重要的数据矛盾。中文总览卡片标签写“开源”，但中文 Pages 详情页、安装命令、英文站导航都将其归为 Pro/私有包。第 1 节保留页面原标签并在路线列注明冲突；第 4 节按实际权限将 Pages 计入受限项。若只按卡片标签机械统计，则受限项是 4 项而不是 5 项。
- **Markdown 重复**：任务清单中 Markdown 出现两次；第 2 节合并为一行，映射表也只保留一行。核心 Markdown 扩展（开源）与 Conversion 的 Markdown 导入/导出（付费服务）已区分。
- **白板与 Composable 分类**：这两组在本次 49 项中文卡片页中没有对应卡片，属于 Pro 侧边栏/产品模块；其权限来自对应详情页和英文介绍页。Whiteboard 的协作入口是独立子路径，不应误认为基础 `WhiteboardKit` 自带云端协作。
- **截图与访问限制**：本报告的工作区中没有找到侧边栏截图文件，映射表严格采用任务消息列出的 22 个分类名。若截图中的实际菜单与这些名称有出入，只需校正映射行，不影响第 1、2 节的功能清单。
- **语义边界**：Compare（Pro 无头比较）与 49 项中的 SnapshotCompare（旧代、Team 计划的快照比较）不是同一个扩展；Conversion 的 DOCX/Markdown 导入导出也不是核心 Markdown 解析扩展。相应 URL、包名与权限已经在表中分开标注。所有命令名、包名与限制均按官方文档快照整理，未做运行时验证。

