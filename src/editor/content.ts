import { defaultWhiteboardShapes } from './WhiteboardView'

const escapeAttr = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const diagramCode = `graph TD
  A[想法] --> B{评审}
  B -->|通过| C[白板方案]
  B -->|补充| D[收集评论]
  C --> E[发布成稿]`

const whiteboardData = escapeAttr(JSON.stringify(defaultWhiteboardShapes()))

const sampleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="280" viewBox="0 0 840 280">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#d9f99d"/>
      <stop offset="1" stop-color="#fde68a"/>
    </linearGradient>
  </defs>
  <rect width="840" height="280" rx="24" fill="#f7f4ec"/>
  <rect x="28" y="28" width="784" height="224" rx="18" fill="url(#g)" opacity="0.55"/>
  <path d="M80 210 C 220 60, 310 250, 450 110 S 660 70, 770 170" fill="none" stroke="#1e1e1c" stroke-width="5" stroke-linecap="round"/>
  <circle cx="80" cy="210" r="14" fill="#1e1e1c"/>
  <circle cx="450" cy="110" r="14" fill="#1e1e1c"/>
  <circle cx="770" cy="170" r="14" fill="#1e1e1c"/>
  <text x="60" y="70" font-family="Georgia, serif" font-size="26" fill="#1e1e1c">本地可嵌入图像 · 支持拖拽 / 缩放</text>
</svg>`
const sampleImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sampleSvg)}`

export const INITIAL_CONTENT = `
<h1><span data-type="emoji" data-name="sparkles">✨</span> KLXQ Editor 功能图谱</h1>
<p class="lead"><strong>KLXQ Editor</strong> 是一个运行在本地的 Tiptap 全功能编辑工作台：从基础排版、富内容块，到审阅、白板、转换与导出，把分散在文档里的能力收拢到一张可操作的图谱中。了解 <a href="https://tiptap.dev" target="_blank" rel="noopener noreferrer nofollow">Tiptap 官网</a>，或直接编辑这段文字开始体验。</p>
<p><strong>粗体</strong>、<em>斜体</em>、<u>下划线</u>、<s>删除线</s>、<code>inlineCode()</code>、<mark data-color="#c7f464" style="background-color: #c7f464; color: inherit">高亮文本</mark>、H<sub>2</sub>O、x<sup>2</sup>、<ruby>漢字<rt>かんじ</rt></ruby>、<span data-type="emoji" data-name="rocket">🚀</span>，以及 <span data-type="mention" data-id="lin-mo" data-label="林墨" data-mention-suggestion-char="@">@林墨</span>。输入 <code>@</code> 或 <code>:</code> 可以触发提及与表情建议。</p>
<h2>1. 文档结构与块级能力</h2>
<ul>
  <li><p>无序列表：把并列的想法排成队列</p></li>
  <li><p>有序列表：为流程建立清晰的先后</p></li>
</ul>
<ol>
  <li><p>先选中一段文字，再使用顶部工具栏格式化</p></li>
  <li><p>把鼠标移到左侧把手，可拖拽或选中整个块</p></li>
</ol>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="true"><p>创建本地编辑器工作台</p></li>
  <li data-type="taskItem" data-checked="false"><p>尝试所有扩展与自定义节点</p></li>
  <li data-type="taskItem" data-checked="false"><p>导出 Markdown、HTML、JSON 与 DOCX</p></li>
</ul>
<blockquote><p>“好的编辑器不是功能列表，而是一张可探索的地图。”—— 本地功能图谱</p></blockquote>
<details open><summary>为什么这是一张“功能图谱”？</summary><div data-type="detailsContent"><p>它把 49 项 Tiptap 能力按 17 个主题组编排；其中 44 项由官方开源扩展直接实现，5 项由本地替代实现。每一项都能在左侧目录中找到说明、文档链接与实现路径。</p></div></details>
<pre><code class="language-javascript">// 代码块由 CodeBlockLowlight 驱动
export function greet(name) {
  return \`你好，\${name}！\`
}
console.log(greet('KLXQ'))</code></pre>
<hr>
<h2>2. 富媒体、嵌入与可交互内容</h2>
<p>图像、视频、音频、图表、白板、分页符与数学公式都可以作为一等节点参与编辑。</p>
<p><img src="${sampleImage}" alt="本地示例图像：一条曲线连接三个节点" class="editor-image"></p>
<div data-youtube-video><iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" allowfullscreen></iframe></div>
<div data-twitch-video><iframe src="https://player.twitch.tv/?channel=twitchdev&parent=localhost"></iframe></div>
<audio src="https://example.com/sample.mp3" controls></audio>
<div data-diagram data-code="${escapeAttr(diagramCode)}"></div>
<div data-whiteboard data-whiteboard="${whiteboardData}"></div>
<p>行内公式示例：<span data-type="inline-math" data-latex="E = mc^2"></span>，以及块级公式：</p>
<div data-type="block-math" data-latex="\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}"></div>
<h2>3. 表格与结构化数据</h2>
<table>
  <tbody>
    <tr><th><p>能力</p></th><th><p>官方实现</p></th><th><p>本地替代</p></th></tr>
    <tr><td><p>富文本编辑</p></td><td><p>StarterKit + 扩展包</p></td><td><p>—</p></td></tr>
    <tr><td><p>评论与审阅</p></td><td><p>Comments</p></td><td><p>comment mark + 快照对比</p></td></tr>
    <tr><td><p>文档对比</p></td><td><p>SnapshotCompare</p></td><td><p>快照 + diff</p></td></tr>
  </tbody>
</table>
<h2>4. 内容保护、插槽与页面控制</h2>
<section data-locked-section data-locked="false" data-title="受保护章节 · 内容护栏">
  <h3>受保护章节（Locked Section）</h3>
  <p>这是一个可锁定章节。点击右上角“锁定”后，任何试图修改其中内容的文档事务都会被拦截；解锁后才能继续编辑，也可以使用移除按钮删除整个章节。</p>
</section>
<p>可复用插槽示例：<span data-slot data-label="发布说明">⟦发布说明⟧</span> — 点击标签可以重命名，它可以代表任何被多方复用的内容片段。</p>
<div data-page-break></div>
<h2>5. 审阅、评论与批注</h2>
<p>审阅批注：<span data-comment-id="comment-1" class="comment-mark">这段话已经过产品与文档团队审阅，可放心发布。</span> 你可以选中任意文字，点击工具栏里的“批注”按钮添加评论标记。</p>
<p>修订模式：<mark data-color="#fde68a" style="background-color: #fde68a; color: inherit">这是一段待确认的修订建议</mark>，保存快照后可在“审阅”面板中与当前版本比较。</p>
<h2>6. 导出与格式转换</h2>
<p>右侧面板可以查看当前文档的 JSON、HTML 与 Markdown；顶部“导入 / 导出”支持 Markdown、HTML、DOCX 的导入，以及 Markdown、HTML、JSON、DOCX 的导出。所有转换均在浏览器本地完成，不上传任何内容。</p>
`
