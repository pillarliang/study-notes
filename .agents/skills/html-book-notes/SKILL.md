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
   * **禁用冠冕堂皇的大词、套话和 AI 黑话**（例如动不动写“哲学”“面向十年级演进”“结构性成本”“静态折叠”“工程红利”“收口”“底层公理”“排雷减法”等）。能直接说“Go 程序编译出来就是一个独立文件，升级 Go 不会搞坏老程序”，就绝不包一层抽象壳。
   * **避免主语省略和模糊缩写**：做跨语言对比时，每一条都要把主语交代清楚（说清是 Go 还是 Python/TS）；涉及版本号、范围、边界时写明具体含义（例如写“在 Go 1.x 大版本内升级，如从 1.20 升到 1.24”，不写含糊的“升 Go 1 版本”），杜绝模棱两可引起理解偏差。
2. **以最新技术为准，淘汰过时内容**
   * 以原书章节为骨架，但遇到书里已经过时的写法或旧版本限制，直接按当前最新稳定版实践来写，并用简短提示框标出“原书之后的新变化”。
   * 例如《Learning Go》第 2 版基于 Go 1.20，写各章时需主动同步 Go 1.21–1.24+ 的真实变化（如 `GOTOOLCHAIN=auto`、`GODEBUG`、Go 1.22 `for` 循环变量修复与 `range int`、`slices`/`maps` 标准库、`net/http` 新路由语法、Go 1.23 `iter` 迭代器、Go 1.24 `go get -tool` / `go tool` 等）。
3. **讲清因果，不要碎片化罗列**
   * 先讲清楚“为什么要这样设计 → 会带来什么结果或坑”，再给代码和细节。
   * 关键机制主动和 Python / TS 对照（例如 Go 分号插入规则 vs JS 的 ASI、Go 整包导入 vs Python/TS 按符号导入）。
   * 章节末尾用一小节“写给 Python / TS 工程师：这一章真正新鲜的几件事”收尾，只提炼真正的新认知，不复述流水账。
4. **忠于原书骨架与练习**
   * 保留原书核心知识点、示例、注意事项和课后练习；每道课后练习配可展开的 `<details>` 参考解答与解释。

## 3. 已登记书目与源 PDF

| 书名 | 源 PDF 路径 | 输出目录与命名 | 现代版本校准基线 |
| --- | --- | --- | --- |
| *Learning Go: An Idiomatic Approach to Real-World Go Programming, 2nd Edition* (Jon Bodner) | `/Users/drew/Documents/study/dev-resources/Learning Go An Idiomatic Approach to Real-world Go Programming, 2nd Edition (Jon Bodner) (z-library.sk, 1lib.sk, z-lib.sk).pdf` | `html-notes/go/chXX-<slug>.html` | Go 1.24+（原书基于 Go 1.20） |

*(后续精读关系型数据库或其他书籍时，在此表追加一行即可。)*

## 4. 标准执行流程

1. **提取原书目标章节全文**
   * 本机默认未安装 `pypdf` / `pdftotext`，使用 macOS 原生 `swift` + `PDFKit` 读取 PDF 目录页码并导出整章文本后再动笔，禁止凭印象编造原书细节。
2. **复用现有 HTML 模板与组件**
   * 参照 `html-notes/go/ch01-setting-up-go-environment.html`，引入 `../assets/tutorial.css` 与 `../assets/tutorial.js`。
   * 侧边栏 `<a class="chapter-link" href="#sec-..." data-chapter="sec-...">` 与正文 `<section class="lesson-section" id="sec-...">` 一一对应，保证滚动高亮正常。
   * 代码块统一使用 `<figure class="am-codeblock">` + `<figcaption class="am-code-head">` + `<pre class="am-code"><code data-lang="...">`（自动获得离线高亮与复制按钮）。
   * 重点提示/警告使用 `.am-callout`（`--ok` / `--warn` / `--err`）；练习参考解答使用 `<details>` 折叠块。
   * 底部 `.chapter-nav` 放“上一章 / 返回总目录 / 下一章”导航。
3. **同步索引与前后章链接**
   * 更新 `html-notes/index.html` 的侧边栏导航、知识库地图和对应书目的章节卡片。
   * 如有上一章，同步更新上一章底部 `.chapter-nav` 和 `<footer>` 的下一章跳转链接。
4. **交付前两项必检**
   * **结构校验**：用 Python `html.parser.HTMLParser` 校验新写和改动的 HTML 文件标签全部正确闭合；如果含 `Makefile` 代码块，确认命令行使用真实 Tab（`\t`）。
   * **去 AI 腔与歧义自检**：从头快速扫一遍标题、导读、表格和总结，删掉堆砌的大词与空泛黑话，同时检查有没有省略主语或缩写导致歧义的地方，确保读起来准确、自然、无歧义。
