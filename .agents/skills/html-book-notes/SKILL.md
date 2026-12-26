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
* 跳过通用编程基础扫盲，重点讲清**这门技术和 Python / TS / C 相比，真正不同在哪**；但**本技术专属的生态概念、工具、路径前缀、环境变量与命令参数**仍按初次接触讲清，不默认读者已了解。

## 2. 写作原则

### 2.1 三条核心原则

1. **顺着人的真实思考链路推进（而不是按大纲灌输）**
   * 从现实开发会遇到的真实问题出发，先交代按直觉做法为何行不通、再出方案，只讲读者走到这一步正需要理解的内容。
   * 拆清底层事实再推导出规则与边界，标出和 Python / TS / C 的真正分叉点，划清编译器硬限制与社区惯例。
   * 不提前剧透后文概念，不放重复复述下文的节首总表，不在代码后一口气堆砌大段无关信息。
2. **用大白话一次讲清一件事**
   * 禁用暖场反问、过渡废话、自我预告、教练口吻、长定语和未拆解的黑话（遇到抽象术语，直接说清“谁对什么做了什么、结果是什么”，必要时括号附英文原词）。
   * 一个小标题、一段代码只讲一个独立概念，不把多种陌生机制混塞在同一示例里；凡前章未讲透的新语法、工具、环境变量或参数，首次出现时当场在正文用大白话讲清。
3. **逻辑关系严丝合缝、名实相符**
   * 有真实先后依赖才按步骤编号，平行可选方案直接并列命名（如“做法一 / 做法二”），不套“第二步 / 第三步”。
   * 不同目的的功能各自按真实目的起标题，不为了形式对仗硬凑“用法一 / 用法二”。
   * 所有标题（章节、代码块、避坑框、折叠块）必须直白自明、不耦合下方例子里的变量名；举的例子与刚讲的规则必须严格一致，不留歧义、特例或多余写法。

### 2.2 代码、图表与版面

* **代码清晰自洽、展示真实变化**：
  * 最小示例放主线，长案例放折叠块；每段代码块就地补全类型与 `main()`，不把裸语句和 `func main()` 混写。
  * 完整语法定义或多行声明用独立代码块，并列 API 用 `- <语法签名>: <一句话用途>` 列表；注释只做单行路标，不往注释里塞参数表。
  * 命令行示例展示默认行为与执行前后的真实输出/文件变化；简短反例直接放进 `.am-callout` 框内，不在框外贴一遍框内又复述。
* **克制使用表格和图示**：只在确实更省眼力（如跨语言对比、选型对照、问题速查表、全章层次总览）时用表格或 SVG；正文不把表格刚写过的内容再念一遍。
* **代码与解说紧贴**：引用代码里的名字或输出时，解释排在该代码之后；总结只讲代码真演过的事。

### 2.3 内容取舍与版本基线

* **聚焦 90% 高频，10% 低频折叠**：日常高频写法在主线讲透，罕见变体或进阶旁支正文只用 1 句交代定位，详细代码和说明收进默认折叠的 `<details class="am-fold ...">`（`--troubleshoot` / `--note` / `--exercise`）。
* **按知识逻辑重组原书**：保留原书全部核心知识点、坑点与课后练习（每题配可运行参考解答），按从大到小的理解顺序重组，不盲从原书松散结构；并列特性顺手标明高频/按需。
* **以最新稳定版为准，不写版本演进史**：过时写法直接按当前最新稳定版最佳实践融入正文。
* **首尾克制**：章头 1–2 句点出主干；章末给极简核心要点和跨语言差异收尾，不凑字数；关键避坑用 `.am-callout`（`--ok` / `--warn` / `--err`）。

## 3. 已登记书目与源 PDF


| 书名                                                                                        | 源 PDF 路径                                                                                                                                                                | 输出目录与命名                   | 现代版本校准基线                                      |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------- |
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
   * **按初次读者视角逐段通读**：确认顺着真实思考链路推进（无黑话、无代码后信息堆砌、无冗余剧透表），逻辑命名名实相符（平行不套步骤、不同目的不硬凑用法一/二），无未解释的新语法/工具/参数，例子与规则严丝合缝；发现卡顿当场改顺后再交付。
