# Tiptap 全功能逆向图谱 / Feature Atlas

一个运行在本地的 Tiptap 全功能编辑器工作台：以「功能图谱」为导航，把 Tiptap 的扩展、节点、Mark、命令、Pro 模块行为和本地替代实现做成可运行、可检查、可编辑的桌面风格 Web UI。

> 不是 Tiptap 官方产品。源码、文档与包依赖版权归各自作者所有；本仓库是围绕公开文档、公开包行为和前端交互的实验性复刻。

## 快速开始

```bash
npm install
npm run dev       # http://127.0.0.1:4300
npm run build       # tsc --noEmit && vite build
npm run build:lib   # 构建 React 组件库到 dist-lib/
npm run preview     # 预览 dist/，默认同样在 4300
npm run typecheck
```

浏览器建议使用最新版 Chrome / Edge。预览服务监听 `127.0.0.1`。

### Windows 构建排错

如果 Vite 的 esbuild 报 `Access is denied`，说明当前用户的 `%TEMP%` 被拒绝写入。可把临时目录指向项目内：

```powershell
$env:TMP = (Join-Path (Get-Location) '.tmp')
$env:TEMP = $env:TMP
npm run build
```

## 作为 React 组件库使用

本仓库同时打包为 React 组件库 `@codingwang-java/tiptap-reverse-atlas`（当前版本 `1.0.0`，发布在 GitHub Packages）。组件自带编辑器所需依赖与样式，宿主项目只需要提供 React 18 及以上版本。已在独立 Vite + React 19 项目中验证 tarball 安装、构建、浏览器运行、`onChange`/`onReady` 回调和 `localStorage` 持久化，并在 `moduleResolution: NodeNext` 下通过类型检查。

### 安装

仓库已公开；包发布到 GitHub Packages。该 npm 注册表即使对公开包也要求认证，个人账号首次发布时包默认私有；如需公开包页面，请在 Package settings → Danger Zone 中调整可见性。在现有 React 项目的 `.npmrc` 中配置 registry 和具备 `read:packages` 权限的 GitHub token：

```ini
@codingwang-java:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

然后安装（React 18 及以上）：

```bash
npm install @codingwang-java/tiptap-reverse-atlas@1.0.0 react react-dom
```

也可以直接使用本地打包产物：`npm run build:lib && npm pack`，再把生成的 `codingwang-java-tiptap-reverse-atlas-*.tgz` 安装到宿主项目。

### 最小用法

```tsx
import { TiptapAtlas } from '@codingwang-java/tiptap-reverse-atlas'
import '@codingwang-java/tiptap-reverse-atlas/style.css'

export function EditorPage() {
  return (
    <TiptapAtlas
      height={720}
      storageKeyPrefix="my-project-editor"
      defaultTitle="项目文档"
      onChange={({ html, json, text }) => {
        console.log(html, json, text)
      }}
      onReady={(editor) => {
        console.log('editor ready', editor)
      }}
    />
  )
}
```

组件只在浏览器端运行（依赖 DOM、`localStorage` 和 `matchMedia`）；在 Next.js App Router 中请放入带 `'use client'` 的客户端组件，或使用 `dynamic(..., { ssr: false })` 加载。

样式文件已经全部限定在 `.tiptap-atlas-root` 内（包括 KaTeX 样式），不会修改宿主页面的 `body` 或全局元素样式。

| Prop | 默认值 | 说明 |
| --- | --- | --- |
| `height` | `'100vh'` | 工作台高度，数字按像素处理，可传任意 CSS 高度；也可以放在带固定高度的父容器中并传 `'100%'` |
| `initialContent` | 内置示例文档 | 当没有已保存内容时使用的初始 HTML 或 Tiptap JSON |
| `storageKeyPrefix` | `'tiptap-atlas'` | 文档、标题、快照、评论的 localStorage key 前缀；同一页面展示多个实例时请传不同值 |
| `defaultTitle` | `'Tiptap 全功能逆向笔记'` | 没有已保存标题时的默认标题 |
| `className` / `style` | — | 外层 `.tiptap-atlas-root` 的类名与内联样式；`style.height` 会覆盖 `height` |
| `onChange` | — | 文档变化时回调 `{ html, json, text }` |
| `onReady` | — | 编辑器实例创建后回调 Tiptap `Editor` |

除组件外，入口还导出 `editorExtensions`、`editorProps`、`setTocListener` 和 `INITIAL_CONTENT`，方便已有项目做无壳的 headless 集成。构建命令为 `npm run build:lib`，产物位于 `dist-lib/`（ESM、CJS、类型声明与 `style.css`）。

## 功能规模

界面左侧图谱目前有 **24 个分类、68 个功能条目**。按实现与验证口径：

- **52 项**：可直接运行（41 项来自中文总览页 49 张官方卡片，另有 11 项已接入的开源核心/辅助扩展：Markdown、CodeBlockLowlight、Link、Image、TableKit、Underline、Strike、Code、Subscript、CharacterCount、Typography）。
- **14 项**：本地等价实现/工作台模块（AI 助手、评论审阅、修订、转换、快照对比、协作光标、粘贴清洗、白板等，覆盖 Pro/云端能力的主要交互）。
- **2 项**：架构映射参考（拖拽手柄的 Vue / vanilla 绑定在工作台中映射到 React 拖拽手柄行为）。
- **49 张官方卡片拆分**：41 项直接运行 + 6 项本地等价 + 2 项架构映射；另 19 条为工作台为覆盖全部文档面补充的条目（11 直接运行 + 8 本地等价）。因此 52 + 14 + 2 = 68。各项浏览器证据见 [`docs/FEATURE_VERIFICATION.md`](docs/FEATURE_VERIFICATION.md)。

### 分类

AI 与审阅、Compare、Conversion、Composable Docs、Diagrams、Pages、白板、文本格式、文本样式、文本块、列表、Mathematics、媒体与嵌入、提及与表情、菜单与拖动手柄、光标、写作辅助、文档辅助、剪贴板与文件、协作光标、Markdown、快照、核心扩展。

### 已实现工作台能力

- 功能图谱：分类折叠、实时搜索、条目详情、官方文档链接、计划/实现状态标签。
- 编辑器：标题、段落、粗体/斜体/下划线/删除线/行内代码/上下标、Ruby 注音、颜色/字号/高亮、对齐、行高、列表/任务列表、引用、代码块、分割线、强制换行、图片、YouTube/Twitch/Audio、表格、提及与 Emoji、链接、Typst/KaTeX 数学公式、Mermaid 图表。
- 内容块：Details 可折叠块、Page、Slot、Content Protection 锁（UI 可开关）、目录、唯一 ID、不可见字符、查找替换、拖动手柄、Bubble/Floating 菜单、Gap/Drop Cursor。
- 审阅：选中文本评论、评论线程解决/删除/跳转、修订接受/拒绝、文档历史与快照。
- AI 助手：本地规则驱动的润色/扩写/摘要/检查清单、审阅模式、替换或追加。
- 转换与导出：DOCX 导出、Markdown/HTML/JSON/TXT 导出、Markdown/HTML/TXT/JSON/DOCX 导入、打印预览、粘贴清洗实验室。
- 快照：手动保存版本、查看/恢复快照、当前文档与快照的文本 Diff、可下载 .diff。
- 白板：本地 SVG 白板节点、自由绘制、几何图形、便签/文本、颜色、擦除、导出 SVG。
- 协作光标：本地模拟多位协作者彩色光标沿文档移动，无需服务器。
- 本地持久化：文档、标题、快照、评论写入 localStorage；刷新后可恢复。
- 输出检查器：实时 HTML、JSON、Markdown、纯文本切换，支持复制。
- 快捷键面板、Zen 模式、页面模式、侧栏折叠、响应式布局与 Toast 提示。

## 文档

- [`docs/FEATURE_CATALOG.md`](docs/FEATURE_CATALOG.md)：按中文概览页 17 组/49 卡片整理的完整功能目录、官方入口、计划与实现映射。
- [`docs/EXTENSION_API_NOTES.md`](docs/EXTENSION_API_NOTES.md)：公开包 API、依赖、命令、扩展配置与注意事项。
- [`docs/PREMIUM_BEHAVIOR.md`](docs/PREMIUM_BEHAVIOR.md)：AI Toolkit、Comments/Review、Compare/SnapshotCompare、Conversion、Composable Docs、Diagrams、Whiteboard、Collaboration、Pages、Tracked Changes、Markdown 等 Pro/云端/付费模块的行为拆解，以及本地浏览器可替代的边界。
- [`docs/FEATURE_VERIFICATION.md`](docs/FEATURE_VERIFICATION.md)：**68 条功能逐项浏览器验证报告**（24 分类、每项状态与 DOM/交互证据摘要、实现边界、与 49 张官方卡片关系）。机器可读结果：[`docs/feature-verification.json`](docs/feature-verification.json)。
- `docs/verification-initial.png`：初始构建验证截图（修复前）。
- `docs/verification-final.png`：最终构建的端到端验证截图。
- `docs/verification-feature-audit.png`：68 条功能逐项审计结束时的界面截图。

## 实现边界与说明

这个项目是**本地可用的完整前端反演/演示**，不是官方闭源后端的泄漏或代理：

1. **Pro / 付费 / 云端功能**：Comments、Tracked Changes、AI Toolkit、Pages、SnapshotCompare、Conversion 服务端、Composable Docs 商业能力等没有公开 npm 包或需要私有 registry / 云服务凭据。工作台提供可交互的本地等价物（评论线程、修订列表、本地 LLM 规则、DOCX/Markdown 转换、快照 Diff、锁定节点与 Slot 等），并在详情里标明限制。
2. **协作**：不连接真实 Yjs 服务器；彩色协作光标是本地定时器模拟，底部状态栏注明「本地模拟」。
3. **文件格式**：DOCX 导出覆盖标题、段落、列表、任务列表、表格、引用、代码块、Mark、图片链接等常用结构；不保证复杂嵌套、批注、页眉页脚与 Word 样式 100% 兼容。PDF/ODT/EPUB 仅支持 HTML/TXT 等本地近似或打印导出，未接入 Tiptap 商业转换 API。
4. **AI**：AI 助手是本地规则引擎，不发送网络请求，也不调用任何外部模型 API；输出结构与提示词仅用于演示交互。
5. **Pages / 白板**：Pages 是本地视觉模式；Whiteboard 是 SVG/React 节点，不是官方商业白板。
6. **Paste Sanitizer**：对粘贴/导入 HTML 做白名单清洗与预览，非浏览器级安全沙箱。
7. **Markdown**：使用 `@tiptap/markdown` 与自研/第三方转换器（marked/mammoth/turndown）进行往返；不支持任意扩展节点的完美 Markdown 保真。
8. **CSS / 布局**：桌面优先，窄屏会自动折叠侧栏；触摸手势和原生移动端细节未做完整适配。

## 目录结构

```text
src/
  App.tsx                 工作台主界面与交互逻辑
  catalog.ts              24 分类 / 68 功能条目数据
  styles.css              工作台 UI 样式
  components/Modals.tsx   AI 助手、转换、快照、粘贴清洗弹窗
  editor/
    extensions.ts         Tiptap 扩展集合（开源节点/Mark/功能）
    customExtensions.ts   本地 Diagram/Whiteboard/PageBreak/Slot/评论/锁/PasteSanitizer
    NodeViews.tsx         图表、锁定块、Slot、外链提示 React 节点视图
    WhiteboardView.tsx    SVG 白板编辑器与导出
    collab.ts             本地协作者光标扩展
    content.ts            初始示例文档
    commands.ts           锁定节点命令工具
    suggestions.ts        @ 提及与 Emoji 建议
  lib/conversion.ts       导入/导出/清洗/DOCX 转换
docs/                     功能目录、API 笔记、Pro 行为拆解、验证截图
scripts/inspect-exports.mjs  依赖导出检查工具
```

## 验证

### 逐项功能审计（68 / 68 通过）

使用本地 Chrome + `playwright-core`，对左侧图谱全部 **24 分类 / 68 功能**逐条打开新页面（清空 localStorage）、点击真实界面控件并断言 DOM/输出。最终结果：**68 项通过，0 项失败，console error 0，page error 0**；其中直接运行 52、本地等价 14、架构映射参考 2。详见 [`docs/FEATURE_VERIFICATION.md`](docs/FEATURE_VERIFICATION.md) 与机器可读的 [`docs/feature-verification.json`](docs/feature-verification.json)（临时审计脚本位于 `.tmp/`，不纳入产品代码）。

### 端到端场景检查（22 / 22 通过）

端到端验证通过本地 Chrome + `playwright-core` 执行（临时脚本位于 `.tmp/`，不纳入产品代码）。最终一轮共 22 项检查全部通过，覆盖：

- 24 分类、68 功能、动态搜索、条目过滤；
- 白板、KaTeX 数学、Mermaid 图表、Details、页面模式；
- HTML 与 Markdown 输出；
- 本地 AI 生成与追加插入；
- 快照保存与文本 Diff；
- DOCX 导出（非空文件）、Markdown 导出与 Markdown 导入替换；
- 粘贴清洗弹窗打开；
- 全程无浏览器 console error / page error。

最终截图见 [`docs/verification-final.png`](docs/verification-final.png)，详细验证产物在 `.tmp/verify-artifacts/`。
