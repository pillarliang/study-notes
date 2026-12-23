---
name: html-book-notes
description: >-
  Write or update chapter-by-chapter HTML study notes in `html-notes/` from
  technical books (such as Learning Go 2nd Edition or relational database
  books). Use this skill ONLY when the user asks to create, revise, or review
  book-based HTML notes under `html-notes/`; do not trigger for regular
  Markdown notes in other directories.
---

# 技术书逐章 HTML 笔记规范（`html-notes/`）

仅用于编写和维护 `study-notes/html-notes/` 下的技术书逐章精读笔记，不影响仓库内其他 Markdown 笔记。

## 1. 读者背景

* Agent 工程师，熟悉 Python、TypeScript 和 C 语言，有一定数据库基础。
* 跳过零基础扫盲，直接按有经验开发者的视角切入，重点讲清**这门技术和 Python / TS（涉及指针、值传递、内存布局、栈/堆、并发底层时加上 C）相比，真正不同在哪**。

## 2. 写作原则

### 2.1 第一原则：直达本质、说人话、从大到小

* **像面对面答疑一样干练直白**：先用最少的语言把本质讲透，能两句说清绝不铺成一整段。去掉一切绕弯的铺垫、说教和教科书腔，但每句话主语、宾语和因果必须完整，不为了省字把话说成半截话或压缩黑话。
* **从大到小（从整体到细节）组织章节**：先讲全局定位（是什么、解决什么问题），再列全主要形态或组成，最后逐个展开细节、规则与边界。**同类概念集中放到一块讲透**，不要东拆一块西拆一块（例如把各种约束散落在不同大节里）。
* **不套固定话术模板**：只有真正存在底层原理或反直觉坑点时，才补 1–2 句讲清原因；不要机械套“先说直觉误区→再讲底层→再给结论”的三步格式。
* **禁用空话、长定语和未拆解的黑话**：
  * 禁暖场反问（“很多开发者刚翻开会纳闷……”）、过渡废话（“看清 A 后，接下来看 B……”）、自我预告（“记住这点，后面会用到……”）、教练口吻（“抓牢”“压干水分”）和虚词大词（“哲学”“深度拆解”“真实痛点”“工程红利”）。
  * 禁用长定语和翻译腔：把“只有所有列出的类型都支持的运算符才能用”这类长定语拆成主谓宾完整的短句。
  * 遇到编译器黑话或直译别扭的术语，直接用大白话说清实际发生了什么，只在确有必要时括号附英文原词。
  * Go 语境下禁止用 `*` 当通配符，避免与指针语法混淆。
* **标题只做目录导航，绝不耦合下方例子**：所有 `<h3>` / `<h4>` 在没看正文和代码前就必须能一眼看懂在讲哪项通用机制，不能偷偷指代下面例子里的角色或名字（如“两个值”“从 Stack 到……”），也不写压缩黑话。

### 2.2 重要规则绝不只写在代码注释或折叠块里

* **代码注释只做路标，正文必须讲清楚**：每段主线代码正下方紧跟简明正文或要点列表，把这段代码演示的核心规则和边界写清楚；行尾注释只解释当前行，不塞后文概念或未演示的变体。
* **新出现的语法和符号必须就地交代**：凡是前几章正文没讲透的语法、关键字或符号（例如接口里不写返回类型代表无返回值、接口里用 `|` 列类型），首次出现时立刻用 1–2 句大白话讲清，绝不默认读者自己猜。

### 2.3 代码、图表与正文严格对应

* **先整体后细节，代码与解说紧贴**：引用某段代码里的名字或输出时，解释必须排在该代码之后；总结只讲代码真演过的事，不硬塞无关内容到同一段代码里（两条独立规则拆成两段短代码）。
* **代码块独立自洽、尽量简短**：
  * 最小示例排在主线前面，长案例放折叠块；每段代码块就地补全用到的类型和 `main()`，不逼读者往回翻找，也不把裸语句和 `func main()` 混写。
  * 首次使用 `T / K / V / E` 等占位符要注明含义；展示真实运行输出。
* **克制使用表格和图示**：只在确实能一眼看清全局（如语法拆解、跨语言差异、选型对照、层次总览）时用表格或 SVG；正文不重复念一遍表格刚写过的内容。

### 2.4 以最新稳定版为准，不写版本演进史

* 以原书知识点为底稿，过时写法直接按最新稳定版的最佳实践融入正文，只在页顶 `reading-rule` 标明一次 `校准版本`，不在正文里写版本演进史。

### 2.5 主线紧凑、旁支折叠

* 保留原书全部核心知识点、坑点和课后练习（每题配可运行参考解答），按从大到小的知识逻辑重排，不盲从原书松散顺序。
* 并列多个特性或 API 时顺手标明高频/按需，帮读者抓重点。
* 章头 1–2 句点出主干即可；章末给出极简核心要点和跨语言差异收尾，不凑字数。
* 关键避坑提醒用 `.am-callout`（`--ok` / `--warn` / `--err`）；按需查看的进阶细节、长示例和课后练习放进默认折叠的 `<details class="am-fold ...">`（`--troubleshoot` / `--note` / `--exercise`）。

## 3. 已登记书目与源 PDF

| 书名 | 源 PDF 路径 | 输出目录与命名 | 现代版本校准基线 |
| --- | --- | --- | --- |
| *Learning Go: An Idiomatic Approach to Real-World Go Programming, 2nd Edition* (Jon Bodner) | `/Users/drew/Documents/study/dev-resources/Learning Go An Idiomatic Approach to Real-world Go Programming, 2nd Edition (Jon Bodner) (z-library.sk, 1lib.sk, z-lib.sk).pdf` | `html-notes/go/chXX-<slug>.html` | Go 1.27（当前最新稳定版 Go 1.27.5；原书基于 Go 1.20） |

*(后续精读关系型数据库或其他书籍时，在此表追加一行即可。)*

## 4. 标准执行流程

1. **提取原书原文并盘点前置概念**
   * 本机默认未安装 `pypdf` / `pdftotext`，用 macOS 原生 `swift` + `PDFKit` 读取 PDF 目录页码并导出整章文本后再动笔，不凭印象编造原书内容。
   * 动笔前快速检索同书目已写章节，列出本章会用到但前章正文还没讲透的概念，规划好在首次出现处就地讲清。
2. **复用现有 HTML 模板与组件**
   * 参照 `html-notes/go/ch01-setting-up-go-environment.html`，在 `<head>` 依次引入 `../assets/boot.js`（同步执行、不加 `defer`）、`../assets/tutorial.css`、`nav.js` 与 `../assets/tutorial.js`（`nav.js` 在 `tutorial.js` 之前）。
   * 颜色只用 `tutorial.css` 定义的变量（`--s50`…`--s900`、`--b50`…`--b900`、`--surface` 等），不写死色值；图片弹窗由 `tutorial.js` 自动生成，不手写 `<dialog id="diagram-view">`。
   * 左侧 `<aside class="sidebar">` 只放统一的 `Study Notes` 壳和 `<nav id="sidebar-nav">`，不在侧栏手写本页小节链接。
   * 每个主小节用 `<section class="lesson-section" id="sec-...">` 且直接子元素为 `<h3>`；代码块用 `<figure class="am-codeblock">` + `<figcaption class="am-code-head">` + `<pre class="am-code"><code data-lang="...">`；折叠块内层用 `<summary><span class="am-fold-tag">标签</span>标题</summary>` + `<div class="am-fold-body">...</div>`，禁止手写行内 `style`。
   * 底部放 `<nav class="chapter-nav" id="chapter-nav" aria-label="页面导航">`，由 `tutorial.js` 自动生成上下章导航。
3. **同步专题清单 `nav.js`**
   * 在对应目录的 `nav.js`（如 `html-notes/go/nav.js`）的 `items` 末尾追加 `{ file, title }`，并按需更新 `upcoming`。无需修改旧章节 HTML 或 `index.html`（仅新增全新书目目录时，再登记 `assets/tutorial.js` 的 `FOLDER_ORDER` 与 `index.html`）。
4. **交付前三项必检**
   * **结构与格式**：用 Python `html.parser.HTMLParser` 校验 HTML 标签全部闭合；确认所有 Go 和 `Makefile` 代码块用真实 Tab（`\t`）缩进；无行内 `style`、无手写 `<dialog id="diagram-view">`；顶部 `reading-rule` 含 `校准版本`。
   * **技术与实测**：全部主线代码和练习解答用本机工具链实测运行，核对真实输出与官方规范，不凭印象写边界结论。
   * **按初次读者视角逐段通读**：重点查 4 件事——有没有读着费劲的压缩黑话或长定语翻译腔；有没有只藏在代码注释或折叠块里的关键规则；有没有讲底层原理跳步、缺前提或因果；有没有标题看不懂或代码与下方正文脱节。发现问题当场改顺后再交付。
