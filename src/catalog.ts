export type Implementation = 'full' | 'local' | 'reference'

export interface Feature {
  id: string
  name: string
  en?: string
  category: string
  description: string
  docs: string
  plan: string
  implementation: Implementation
  note?: string
  official: boolean
}

export interface Category {
  id: string
  label: string
  hint: string
  features: Feature[]
}

const docs = (path: string) => `https://tiptap.zhcndoc.com${path}`

const f = (
  id: string,
  category: string,
  name: string,
  description: string,
  path: string,
  plan: string,
  implementation: Implementation,
  options: Partial<Feature> = {},
): Feature => ({
  id,
  category,
  name,
  description,
  docs: docs(path),
  plan,
  implementation,
  official: true,
  ...options,
})

const extra = (
  id: string,
  category: string,
  name: string,
  description: string,
  path: string,
  plan: string,
  implementation: Implementation,
  options: Partial<Feature> = {},
): Feature => f(id, category, name, description, path, plan, implementation, { official: false, ...options })

export const categories: Category[] = [
  {
    id: 'ai',
    label: 'AI',
    hint: 'Agent 读写、审阅与流式编辑',
    features: [
      f(
        'ai-client',
        'ai',
        'Client AI Toolkit',
        '为 AI 代理提供可在浏览器中直接读取和编辑文档的工具。',
        '/ai/ai-toolkit/client/overview',
        '付费附加项',
        'local',
        {
          en: 'Client AI Toolkit',
          note: '本地替代：规则式生成 + 审查队列 + 流式写入。真实模型与 Server AI Toolkit 需要 Tiptap 凭据。',
        },
      ),
    ],
  },
  {
    id: 'review',
    label: '审阅',
    hint: 'Comments、建议与修订',
    features: [
      extra(
        'comments',
        'review',
        'Comments',
        '选中文本创建线程评论、回复、解决，支持在文档内高亮与右侧线程列表。',
        '/comments/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Comments / Review',
          note: '本地替代：自建 comment mark + localStorage 线程模型，不包含云端评论 API / Webhooks。',
        },
      ),
      extra(
        'tracked-changes',
        'review',
        'Tracked Changes',
        '将编辑建议以队列形式预览、接受或拒绝，模拟审阅工作流。',
        '/tracked-changes/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Tracked Changes',
          note: '本地替代：建议队列 + 差异预览；不是 Pro 包的原生红线标记。',
        },
      ),
    ],
  },
  {
    id: 'compare',
    label: 'Compare',
    hint: '版本差异与快照对比',
    features: [
      f(
        'snapshot-compare',
        'compare',
        'SnapshotCompare',
        '比较文档快照，查看两个版本之间的更改。',
        '/collaboration/documents/snapshot-compare',
        'Team 计划',
        'local',
        {
          en: 'SnapshotCompare',
          note: '本地替代：jsdiff 词级差异 + 快照存储。',
        },
      ),
      extra(
        'compare-inline',
        'compare',
        '文档比较与分栏',
        '在两个快照或当前文档之间输出词级差异，支持恢复旧版本。',
        '/compare/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Compare / Split View',
          note: '本地替代：并排差异与统一差异视图，不依赖 Compare 云服务。',
        },
      ),
    ],
  },
  {
    id: 'conversion',
    label: 'Conversion',
    hint: '导入、导出与格式转换',
    features: [
      extra(
        'conversion',
        'conversion',
        'Conversion',
        '在浏览器内导入与导出 HTML、Markdown、JSON、TXT、DOCX，以及打印/PDF。',
        '/conversion/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Conversion',
          note: '本地替代：mammoth 导入 DOCX、docx 导出 DOCX、浏览器打印 PDF；不包含 ODT/EPUB 服务端高保真转换。',
        },
      ),
    ],
  },
  {
    id: 'composable',
    label: 'Composable Docs',
    hint: '内容保护、插槽与拼装式文档',
    features: [
      extra(
        'composable-protection',
        'composable',
        '内容保护 / Locked Sections',
        '把选中的块包进受保护区域，阻止文档内修改，并可在节点视图中解除锁定。',
        '/composable-docs/content-protection/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Content Protection',
          note: '本地替代：自定义 lockedSection 节点 + filterTransaction 事务拦截。',
        },
      ),
      extra(
        'composable-slots',
        'composable',
        'Slots / 插槽',
        '插入命名插槽占位符，模拟可组合文档中可替换的片段。',
        '/composable-docs/slots/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Slots',
          note: '本地替代：slot 内联原子节点；真实插槽解析与策略引擎需要 Pro。',
        },
      ),
    ],
  },
  {
    id: 'diagrams',
    label: 'Diagrams',
    hint: '文本驱动的图表节点',
    features: [
      extra(
        'diagrams',
        'diagrams',
        'Diagrams / Mermaid',
        '在文档中插入图表节点，直接编辑 Mermaid 源码并实时渲染。',
        '/diagrams/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Diagrams',
          note: '本地替代：自定义 diagram 节点 + mermaid 渲染；不是 Tiptap Pro Diagrams 的 schema。',
        },
      ),
    ],
  },
  {
    id: 'pages',
    label: 'Pages',
    hint: '纸张、页边距与分页符',
    features: [
      f(
        'pages',
        'pages',
        'Pages',
        '将编辑器转换为分页文档界面，并支持页边距和分页符。',
        '/pages/getting-started/overview',
        '卡片: 开源 / 实际 Pro',
        'local',
        {
          en: 'Pages',
          note: '本地替代：A4/Letter 纸张画布、页边距、页眉页脚、缩放与显式分页符；不是稳定分页布局引擎。',
        },
      ),
    ],
  },
  {
    id: 'whiteboard',
    label: '白板',
    hint: '形状、自由绘制与插入文档',
    features: [
      extra(
        'whiteboard',
        'whiteboard',
        'Whiteboard',
        '全屏白板：选择、粘滞便签、矩形、椭圆、直线、自由绘制，导出 SVG/PNG/JSON 并嵌入文档。',
        '/editor/whiteboard/getting-started/overview',
        '付费附加项',
        'local',
        {
          en: 'Whiteboard',
          note: '本地替代：SVG 白板编辑器嵌入自定义 whiteboard 节点；不含 Yjs 白板协作与框架。',
        },
      ),
    ],
  },
  {
    id: 'text-formatting',
    label: '文本格式',
    hint: '字符级标记',
    features: [
      f('ruby-text', 'text-formatting', 'Ruby 文本', '使用 HTML Ruby 注音添加阅读指南，包括振假名。', '/editor/extensions/marks/ruby-text', '开源', 'full'),
      f('superscript', 'text-formatting', '上标', '写在正常行之上，以显示你处于下一个层次。', '/editor/extensions/marks/superscript', '开源', 'full'),
      f('italic', 'text-formatting', '斜体', '帮助您强调文本；不过这并不会让您更接近意大利。', '/editor/extensions/marks/italic', '开源', 'full'),
      f('bold', 'text-formatting', '粗体', '让你的文字加粗，突出显示。', '/editor/extensions/marks/bold', '开源', 'full'),
      f('highlight', 'text-formatting', '高亮', '让文本通过色彩斑斓的高亮效果看起来更酷。', '/editor/extensions/marks/highlight', '开源', 'full'),
    ],
  },
  {
    id: 'text-styling',
    label: '文本样式',
    hint: '字号、对齐与行高',
    features: [
      f('font-size', 'text-styling', '字体大小', '在编辑器中设置字体大小。', '/editor/extensions/functionality/fontsize', '开源', 'full'),
      f('text-align', 'text-styling', '文本对齐', '左对齐、右对齐、居中，无论怎么样！任意对齐文本。', '/editor/extensions/functionality/textalign', '开源', 'full'),
      f('line-height', 'text-styling', '行高', '为您的编辑器添加文本行高支持。', '/editor/extensions/functionality/line-height', '开源', 'full'),
    ],
  },
  {
    id: 'text-blocks',
    label: '文本块',
    hint: '结构节点',
    features: [
      f('details', 'text-blocks', 'Details', '在编辑器内容中添加可折叠的详情节点。', '/editor/extensions/nodes/details', '开源', 'full'),
      f('details-content', 'text-blocks', 'DetailsContent', '为你的 details 节点添加内容。', '/editor/extensions/nodes/details-content', '开源', 'full'),
      f('details-summary', 'text-blocks', 'DetailsSummary', '为你的 details 节点添加一个摘要。', '/editor/extensions/nodes/details-summary', '开源', 'full'),
      f('heading', 'text-blocks', 'Heading', '使用标题结构内容（最多支持 6 种不同级别）。', '/editor/extensions/nodes/heading', '开源', 'full'),
      f('blockquote', 'text-blocks', '引用块', '引用他人内容会让你看起来更聪明。', '/editor/extensions/nodes/blockquote', '开源', 'full'),
      f('document', 'text-blocks', '文档', '每个人都需要它，但没人谈论它：文档扩展。', '/editor/extensions/nodes/document', '开源', 'full'),
      f('horizontal-rule', 'text-blocks', '横线', '代码越少越好，但有时你只需要多行。', '/editor/extensions/nodes/horizontal-rule', '开源', 'full'),
      f('paragraph', 'text-blocks', '段落', '妈，看！我在网上写了一个段落。', '/editor/extensions/nodes/paragraph', '开源', 'full'),
      f('hard-break', 'text-blocks', '硬换行', '有时候我们都需要一个换行，即使只是一个换行符。', '/editor/extensions/nodes/hard-break', '开源', 'full'),
    ],
  },
  {
    id: 'lists',
    label: '列表',
    hint: '有序、无序与任务列表',
    features: [
      f('list-kit', 'lists', 'List kit', '所有必要的列表扩展都在一个里面。没有比这更好的了。', '/editor/extensions/functionality/list-kit', '开源', 'full', {
        note: '本应用使用 StarterKit 的列表 + @tiptap/extension-list 的 TaskList/TaskItem 的等价组合。',
      }),
      f('bullet-list', 'lists', 'Bullet list', '使用几个项目符号，所有内容看起来更加严肃。', '/editor/extensions/nodes/bullet-list', '开源', 'full'),
      f('task-list', 'lists', '任务列表', '添加任务支持（虽然不会确保你真正完成它们）。', '/editor/extensions/nodes/task-list', '开源', 'full'),
      f('task-item', 'lists', '任务项', '实际的任务；没有它，任务列表将毫无意义。', '/editor/extensions/nodes/task-item', '开源', 'full'),
      f('ordered-list', 'lists', '有序列表', '如果无序列表看起来不够严肃，可以在前面加上数字。', '/editor/extensions/nodes/ordered-list', '开源', 'full'),
    ],
  },
  {
    id: 'mathematics',
    label: 'Mathematics',
    hint: 'LaTeX 行内与块级公式',
    features: [
      f('mathematics', 'mathematics', 'Mathematics', '使用 LaTeX 编写并渲染数学公式。', '/editor/extensions/nodes/mathematics', '开源', 'full'),
    ],
  },
  {
    id: 'media',
    label: '媒体和嵌入内容',
    hint: '视频与音频',
    features: [
      f('twitch', 'media', 'Twitch', '轻松将 Twitch 视频嵌入到您的文档中。', '/editor/extensions/nodes/twitch', '开源', 'full'),
      f('youtube', 'media', 'YouTube', '轻松将 YouTube 视频嵌入到您的文档中。', '/editor/extensions/nodes/youtube', '开源', 'full'),
      f('audio', 'media', '音频', '直接在文档中嵌入音频文件。', '/editor/extensions/nodes/audio', '开源', 'full'),
    ],
  },
  {
    id: 'mentions',
    label: '提及和表情符号',
    hint: 'Emoji 与 Mention 节点',
    features: [
      f('emoji', 'mentions', 'Emoji', '将表情符号呈现为行内节点，对于不支持的表情符号则使用备用图片。', '/editor/extensions/nodes/emoji', '开源', 'full'),
      f('mention', 'mentions', '提及', '通过建议弹出框提及其他用户，完全控制渲染。', '/editor/extensions/nodes/mention', '开源', 'full'),
    ],
  },
  {
    id: 'menus',
    label: '菜单和拖动手柄',
    hint: '气泡、浮动菜单与块拖拽',
    features: [
      f('drag-handle-react', 'menus', 'Drag handle React', '你是否曾想过在基于 React 的编辑器中拖动节点？我们也有同样的需求。', '/editor/extensions/functionality/drag-handle-react', '开源', 'full'),
      f('bubble-menu', 'menus', '弹出菜单', '添加一个在文本上方弹出的工具栏。非常适合应用内联格式。', '/editor/extensions/functionality/bubble-menu', '开源', 'full'),
      f('drag-handle-vue', 'menus', '拖拽句柄 Vue', '您是否曾希望在基于 Vue 的编辑器中拖动节点？好吧，我们也有这个想法。', '/editor/extensions/functionality/drag-handle-vue', '开源', 'reference', {
        note: 'React 工作台不重复打包 Vue 适配器；行为由 DragHandle React 演示。',
      }),
      f('drag-handle', 'menus', '拖拽手柄', '你是否曾经想在编辑器中拖拽节点？好吧，我们也想——所以这里有一个扩展。', '/editor/extensions/functionality/drag-handle', '开源', 'reference', {
        note: '原生 DragHandle 由 React 组件包装，使用相同底层插件。',
      }),
      f('floating-menu', 'menus', '浮动菜单', '使工具栏在空行上自动出现。', '/editor/extensions/functionality/floatingmenu', '开源', 'full'),
    ],
  },
  {
    id: 'cursor',
    label: '光标和选区',
    hint: 'Dropcursor 与 Gapcursor',
    features: [
      f('dropcursor', 'cursor', 'Dropcursor', '当在编辑器内拖动某物时，添加一个光标。', '/editor/extensions/functionality/dropcursor', '开源', 'full'),
      f('gapcursor', 'cursor', 'Gapcursor', 'Gapcursor 可以防止光标在…一个空隙处卡住。', '/editor/extensions/functionality/gapcursor', '开源', 'full'),
    ],
  },
  {
    id: 'writing',
    label: '写作辅助',
    hint: '占位符、撤销、搜索与隐形字符',
    features: [
      f('placeholder', 'writing', '占位符', '配置一个有用的占位符以填充空白。', '/editor/extensions/functionality/placeholder', '开源', 'full'),
      f('undo-redo', 'writing', '撤销/重做', '轻松在您的 Tiptap 编辑器中撤销和重做更改，允许您恢复或重新应用编辑。', '/editor/extensions/functionality/undo-redo', '开源', 'full'),
      f('find-replace', 'writing', '查找和替换', '在编辑器中搜索、高亮、导航和替换文本。', '/editor/extensions/functionality/find-and-replace', '开源', 'full'),
      f('invisible-characters', 'writing', '隐形字符', '允许您的用户查看空格、硬换行和段落等隐形字符。', '/editor/extensions/functionality/invisiblecharacters', '开源', 'full'),
    ],
  },
  {
    id: 'document-helpers',
    label: '文档辅助',
    hint: 'ID、尾节点与目录',
    features: [
      f('unique-id', 'document-helpers', 'Unique ID', '为每个节点添加唯一 ID 并跟踪它们。', '/editor/extensions/functionality/uniqueid', '开源', 'full'),
      f('trailing-node', 'document-helpers', '尾节点', '尾节点扩展在编辑器的最后一个块节点后添加一个节点。', '/editor/extensions/functionality/trailing-node', '开源', 'full'),
      f('table-of-contents', 'document-helpers', '目录', '添加一个列出所有锚点或标题的目录。', '/editor/extensions/functionality/table-of-contents', '开源', 'full'),
    ],
  },
  {
    id: 'clipboard',
    label: '剪贴板和文件',
    hint: '拖放/粘贴文件与 HTML 清洗',
    features: [
      f('file-handler', 'clipboard', '文件处理器', '您是否想过将文件拖放或粘贴到编辑器中？我们也有这个需求。', '/editor/extensions/functionality/filehandler', '开源', 'full'),
      f('paste-handler', 'clipboard', '粘贴处理程序', '自动清理和规范化来自 Microsoft Excel、Word 和 Google Docs 等外部来源的粘贴内容。', '/editor/extensions/functionality/paste-handler', 'Team 计划', 'local', {
        note: '本地替代：transformPastedHTML 清洗 style/class/meta 并把 b/i 规范化为 strong/em；不包含 Pro 的全量转换器。',
      }),
    ],
  },
  {
    id: 'collaboration',
    label: '协作光标',
    hint: '跨标签页同步与远端光标',
    features: [
      f('collaboration-caret', 'collaboration', '协作光标', '在他们输入时查看其他用户的光标和名字。', '/editor/extensions/functionality/collaboration-caret', '开源', 'local', {
        note: '本地替代：BroadcastChannel 多标签页同步（最后写入优先）+ 远端选区覆盖层；不是 Yjs CRDT。',
      }),
    ],
  },
  {
    id: 'markdown',
    label: 'Markdown',
    hint: '解析、序列化与往返',
    features: [
      extra('markdown', 'markdown', 'Markdown', '以 Markdown 导入/导出文档，并与编辑器 schema 往返。', '/editor/markdown', '开源', 'full', {
        en: 'Markdown',
        note: '使用 @tiptap/markdown 的 Markdown 扩展与 getMarkdown()。',
      }),
    ],
  },
  {
    id: 'snapshots',
    label: '文档',
    hint: '快照与版本历史',
    features: [
      f('snapshot', 'snapshots', '快照', '文档版本历史，用于手动和自动版本管理您的文档。', '/collaboration/documents/snapshot', 'Start 计划', 'local', {
        note: '本地替代：localStorage 手动快照 + 恢复；不包含 Tiptap 文档服务器自动快照。',
      }),
    ],
  },
  {
    id: 'core',
    label: '补充核心扩展',
    hint: '真实编辑器工作台额外覆盖',
    features: [
      extra('code-block', 'core', 'CodeBlockLowlight', '带 lowlight 语法高亮的代码块。', '/editor/extensions/nodes/code-block', '开源', 'full'),
      extra('link', 'core', 'Link', '链接标记、自动链接与安全属性。', '/editor/extensions/marks/link', '开源', 'full'),
      extra('image', 'core', 'Image', '图片节点与本地文件插入。', '/editor/extensions/nodes/image', '开源', 'full'),
      extra('table', 'core', 'TableKit', '表格、行、列、表头与单元格操作。', '/editor/extensions/nodes/table', '开源', 'full'),
      extra('underline', 'core', 'Underline', '下划线标记。', '/editor/extensions/marks/underline', '开源', 'full'),
      extra('strike', 'core', 'Strike', '删除线标记。', '/editor/extensions/marks/strike', '开源', 'full'),
      extra('inline-code', 'core', 'Code', '行内代码标记。', '/editor/extensions/marks/code', '开源', 'full'),
      extra('subscript', 'core', 'Subscript', '下标标记。', '/editor/extensions/marks/subscript', '开源', 'full'),
      extra('character-count', 'core', 'CharacterCount', '字数/字符统计与上限支持。', '/editor/extensions/functionality/character-count', '开源', 'full'),
      extra('typography', 'core', 'Typography', '智能标点、破折号、引号等排版输入规则。', '/editor/extensions/functionality/typography', '开源', 'full'),
    ],
  },
]

export const features: Feature[] = categories.flatMap((category) => category.features)

export const featureMap: Record<string, Feature> = Object.fromEntries(features.map((feature) => [feature.id, feature]))

export const categoryMap: Record<string, Category> = Object.fromEntries(
  categories.map((category) => [category.id, category]),
)

export const officialFeatures = features.filter((feature) => feature.official)

export const implementationLabels: Record<Implementation, string> = {
  full: '官方开源扩展可运行',
  local: '本地功能替代',
  reference: '文档/适配器映射',
}

export const planTone = (plan: string) => {
  if (plan.includes('开源')) return 'green'
  if (plan.includes('Team')) return 'blue'
  if (plan.includes('Start')) return 'amber'
  return 'purple'
}

export const totalFeatureCount = features.length
export const fullImplementationCount = features.filter((feature) => feature.implementation === 'full').length
export const localImplementationCount = features.filter((feature) => feature.implementation === 'local').length
export const referenceImplementationCount = features.filter((feature) => feature.implementation === 'reference').length
export const officialImplementationCount = officialFeatures.filter((feature) => feature.implementation === 'full').length
