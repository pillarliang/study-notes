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

* Agent 工程师，熟悉 Python 和 TypeScript，有一定数据库基础。
* 跳过零基础扫盲，直接按有经验开发者的视角切入，重点讲清**“这门技术和 Python / TS 或已有经验相比，真正不同在哪”**。

## 2. 核心写作标准

1. **说人话，讲本质，不留歧义（最高优先级）**
   * 用朴实、直接、准确的大白话把原理、因果和结论讲透。
   * **禁用大词套话、AI 黑话与导语/过渡废话**：
     * 禁大词黑话（如“哲学”“面向十年级演进”“结构性成本”“静态折叠”“工程红利”“收口”“底层公理”“排雷减法”等）；能直接说“Go 程序编译出来就是一个独立文件，升级 Go 不会搞坏老程序”，就绝不包一层抽象壳。
     * 禁暖场反问（“很多开发者刚翻开会纳闷……”）、机械过渡（“看清 A 后，接下来看 B……”）、目录复述和自我预告（“记住这个机制，后面会串起……”）；能直接给结论、表格或代码就不先铺垫。
   * **跨章前置概念盘点，避免主语省略、半截术语、折叠区遮挡和不对等对比**：
     * **写新章前必须扫描前几章**：盘点本章即将出现的核心 Go 概念、关键字与专业术语（如 `nil`、`panic`、`运算符重载`、`切片头部`、`指针`、`接口`、`通道` 等）在已写章节中是否**真正解释过**（只顺口提过名字、或**仅在默认折叠的 `<details class="am-fold">` 里解释过**都不算正文已解释）。凡是前面正文未讲透、而在本章正文首次正式登场的概念，**必须在正文首次出现处（或章节开篇基础小节）立刻用大白话 + Python / TS 对照讲清**，绝不先甩概念、隔几节再解释。
     * **新语法模板必须显式拆解槽位，主动排掉 Python / TS 视觉惯性坑，禁止偷渡未讲过的语法糖**：首次引入新的声明或类型语法（如 `var 变量名 类型 = 初始值`、`[长度]元素类型`、`[]元素类型`、`map[Key类型]Value类型`、`struct { ... }{ ... }`、`(*T)(x)`、`if 初始化; 条件` 等）时，先给出**带中文槽位名的语法模板**（若用 `T / K / V / N` 等字母简写，首次出现必须注明含义，且不要在同一段混用多种占位风格），紧接着一句话点破与 Python / TS 容易看错的符号位置（如声明无冒号且类型在后、容器修饰符在前、`map[K]V` 的 Value 外无方括号、`struct{}{}` 前半是类型后半是字面量），并在第一个具体代码示例旁用行内注释把槽位一一对上号。**严禁在改写原书代码时擅自换成正文还没教过的简写或语法糖**（例如把原书完整的 `[]string{...}` 悄悄省成 `{...}` 却没先讲清嵌套复合字面量省略规则）。
     * 跨语言对比时交代清楚主语（是 Go 还是 Python/TS）；对比表左右两列的要点必须**一一对称**，不要左边提了两点、右边漏回一点让人犯嘀咕。
     * 凡是出现抽象规则、冷门符号或尚未学到的跨章概念（如前导 `0` 八进制、向零截断、`comma ok`、`if 初始化; 条件`），顺手用**一个极短例子或半句大白话**点透（例如用 `010` 其实是八进制 `8` 说明坑在哪，用 `-7 / 2 == -3` 说明向零截断），**不要为了省字数只甩干规则，也绝不要展开长篇大论**。
     * 超过 3 条的并列核心要点直接拆成 `<ul>` / `<ol>` 列表，不要塞进一段用分号硬连；**禁止在一句话里连塞 3 层以上括号补注**——凡是需要多层拆解的进阶/冷门写法（如 `map[T]struct{}` 模拟 Set），移进紧随其后的 `<details class="am-fold am-fold--note">` 折叠块，用逐行带注释的短代码讲清，别往主线一句里硬塞。
2. **以最新技术为准，淘汰过时内容**
   * 以原书章节知识点为基准，遇到书里已经过时的写法或旧版本限制，直接按当前最新稳定版实践来写（写作前先确认当前最新稳定版，并与本机已装版本对齐），并用简短提示框标出“原书之后的新变化”。
   * 例如《Learning Go》第 2 版基于 Go 1.20，写各章时需主动同步 Go 1.21–1.27 的真实变化（如 `GOTOOLCHAIN=auto`、`GODEBUG`、Go 1.22 `for` 循环变量修复与 `range int`、`slices`/`maps` 标准库、`net/http` 新路由语法、Go 1.23 `iter` 迭代器、Go 1.24 `go get -tool` / `go tool`、Go 1.26 重写的 `go fix` 现代重构器等）。
3. **讲清因果，标明工程优先级，不要碎片化罗列**
   * 先讲清楚“为什么要这样设计 → 会带来什么结果或坑”，再给代码和细节。
   * **主动标注真实开发中的使用频率与取舍**：每当一节并列介绍多个类型、语法变体或 API 时，不要平铺成同等重要的字典条目——直接标出谁是天天用的主力、谁按需用、谁几乎用不到（例如 `int` / `byte` / `rune` vs `uint` / `uintptr`），并用一句话点出“现阶段重点记哪几个”，帮读者省掉无效记忆负担。
   * 关键机制主动和 Python / TS 对照（例如 Go 分号插入规则 vs JS 的 ASI、Go 整包导入 vs Python/TS 按符号导入）。
   * 章节末尾用一小节“写给 Python / TS 工程师：这一章真正新鲜的几件事”收尾，只提炼真正的新认知，不复述流水账。
4. **原书只是素材底稿，按知识内在逻辑组织**
   * 原书、PDF 和原始教程只是基准素材，不机械照搬原书的跳转编排——保留全部核心知识点、示例、注意事项和课后练习（每道练习配 `<details class="am-fold am-fold--exercise">` 参考解答），但**小节顺序与归属必须按知识依赖与因果重排**：
     * **同一概念的本质与机制就近收拢**：例如 Go 的“无类型（untyped）”机制属于字面量本身的核心属性，直接写进字面量小节，不随原书拆散到类型转换或变量声明里。
     * **新体系开篇先给全景**：首次进入整套语言体系（如变量类型）时，开篇直接给出全貌分类表并标注本章定位，避免读者只见局部不见全貌。
     * **日常高频用法不随原书延迟**：某个动手立刻用得上的用法被原书排到后面（如 `go run` 拖到 Ch.11），就地顺手带出一句用法和差异。
5. **主线与旁支分层（就近折叠、视觉降噪）**
   * 正文主线只保留核心原理、因果对比和最小可运行示例，避免把“出问题才看”或“懂的人直接跳过”的内容平铺进主线打断阅读节奏。
   * **必须看到的关键提醒**（避坑警告、安全警告、原书之后的重大版本变化）使用默认展开的 `.am-callout`（`--ok` / `--warn` / `--err`）。
   * **按需查看的旁支内容**（排错速查、概念补注、特定平台手动步骤、进阶/边缘语法、练习参考解答）一律就近放入默认折叠的 `<details class="am-fold ...">` 组件，内层用 `<summary><span class="am-fold-tag">标签</span>标题</summary>` + `<div class="am-fold-body">...</div>`：
     * 排错排查：`am-fold am-fold--troubleshoot`（标签如 `排错速查`）
     * 概念补注 / 平台补充 / 进阶用法：`am-fold am-fold--note`（标签如 `概念补注`、`Linux 补充`、`进阶用法`）
     * 课后练习 / 自检问答：`am-fold am-fold--exercise`（标签如 `练习 1`、`Q1`）

## 3. 已登记书目与源 PDF

| 书名 | 源 PDF 路径 | 输出目录与命名 | 现代版本校准基线 |
| --- | --- | --- | --- |
| *Learning Go: An Idiomatic Approach to Real-World Go Programming, 2nd Edition* (Jon Bodner) | `/Users/drew/Documents/study/dev-resources/Learning Go An Idiomatic Approach to Real-world Go Programming, 2nd Edition (Jon Bodner) (z-library.sk, 1lib.sk, z-lib.sk).pdf` | `html-notes/go/chXX-<slug>.html` | Go 1.27（当前最新稳定版 Go 1.27.5；原书基于 Go 1.20） |

*(后续精读关系型数据库或其他书籍时，在此表追加一行即可。)*

## 4. 标准执行流程

1. **提取原书目标章节全文 + 盘点前章已讲概念**
   * 本机默认未安装 `pypdf` / `pdftotext`，使用 macOS 原生 `swift` + `PDFKit` 读取 PDF 目录页码并导出整章文本后再动笔，禁止凭印象编造原书细节。
   * 动笔前快速检索同书目已写的前置章节，列出本章会用到但前章尚未定义过的概念（如 `nil`、`panic`、`指针`、`方法` 等），规划好在首次出现处就地讲透。
2. **复用现有 HTML 模板与组件**
   * 参照 `html-notes/go/ch01-setting-up-go-environment.html`，在 `<head>` 中依次引入 `../assets/boot.js`（同步执行、不加 `defer`，在绘制前设定深浅色主题与侧栏收起状态，避免翻页闪动）、`../assets/tutorial.css`、`nav.js` 与 `../assets/tutorial.js`（`nav.js` 必须在 `tutorial.js` 之前）。
   * 页面内如需少量专属样式，颜色只用 `tutorial.css` 定义的变量（中性色 `--s50`…`--s900`、强调色 `--b50`…`--b900`、`--surface` 等），禁止写死色值，保证深色模式可读。图片放大弹窗由 `tutorial.js` 自动生成，无需手写 `<dialog id="diagram-view">`。
   * 左侧 `<aside class="sidebar">` 只放统一的 `Study Notes` 占位壳和 `<nav id="sidebar-nav">`，由 `tutorial.js` 自动加载各目录 `nav.js` 渲染全站统一的文件夹导航并高亮当前章；**不要在左侧栏手写本页小节链接**。
   * 正文每个主小节必须使用 `<section class="lesson-section" id="sec-...">` 且直接子元素为 `<h3>`，`tutorial.js` 会自动提取生成右侧 hover 悬浮页内大纲与滚动进度高亮。
   * 代码块统一使用 `<figure class="am-codeblock">` + `<figcaption class="am-code-head">` + `<pre class="am-code"><code data-lang="...">`（自动获得离线高亮与复制按钮）。
   * 重点提示/警告使用 `.am-callout`（`--ok` / `--warn` / `--err`）；排错速查、概念补注、平台补充与练习参考解答统一使用 `<details class="am-fold am-fold--troubleshoot|--note|--exercise">` 折叠块（禁止手写行内 `style`）。
   * 底部放 `<nav class="chapter-nav" id="chapter-nav" aria-label="页面导航">`，由 `tutorial.js` 根据 `nav.js` 自动生成“上一章 / 回到顶部 / 下一章”。
3. **同步专题清单 `nav.js`**
   * 在对应书目目录的 `nav.js`（如 `html-notes/go/nav.js`）的 `items` 末尾追加本章 `{ file, title }`，并按需更新 `upcoming`。
   * `index.html` 书架卡片的章数/最新章链接、全站统一左侧文件夹目录以及上一章底部的「下一章」跳转均会自动同步，**无需修改旧章节 HTML 或 `index.html`**（仅新增全新书目/专题目录时，在 `assets/tutorial.js` 的 `FOLDER_ORDER`、`index.html` 的 `<head>` 与主区卡片登记该目录即可）。
4. **交付前三项必检**
   * **结构与格式校验**：用 Python `html.parser.HTMLParser` 校验新写和改动的 HTML 文件标签全部正确闭合；确认所有 Go 代码块和 `Makefile` 命令行均使用真实 Tab（`\t`）缩进（禁止 4 空格）；确认顶部 `reading-rule` 包含 `校准版本`，且未手写 `tutorial.js` 已自动生成的 `<dialog id="diagram-view">`。
   * **技术规范与代码实测核验**：凡是涉及语法规则完整清单（如分号插入规则的所有 token）、编译期 vs 运行时差异（如常量除零 vs 变量除零、`len(字符串常量)` vs `len(字符串变量)`）、`nil` / 边界输入行为（如 `clear(nilMap)` 仍保持 `nil`）或 Go 新版本特性，必须对照官方规范或用本机 `go doc` / `go run` 实测确认，**禁止凭印象漏项，也禁止套用其他语言的不准确术语**（如把 Go 切片/Map 统称为“引用类型”）。
   * **去废话、去 AI 腔与“自问会不会看懵”自检**：从头以初次接触该概念的读者视角快速扫一遍正文、表格和折叠块——删掉导语式反问铺垫、小节间过渡套话、自我预告、大词与空话；**按从上到下的阅读顺序核对知识依赖，确保没有“在解释 B 之前先甩出依赖 B 的 API 或选型表”的倒挂**（例如不能在讲清 `cap` 和 `append` 之前就先铺开 `make([]T, 0, cap)` 选型表）；**逐一核对本章出现的 Go 专有词、新语法模板与未学前置写法是否已在正文首次出现处讲清槽位和防误读点**（不依赖折叠块里解释过）；检查有没有“只甩干规则没给短例子”“对比表左右不对称”“顺口丢出未解释术语”的地方并就地补半句大白话（同时删掉不必要的冷门冗余），并确认关键结论用 `<strong>` 克制标出。
