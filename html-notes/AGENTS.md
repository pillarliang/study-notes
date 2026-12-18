# `html-notes/` 工作区规则

本规则仅在工作区位于 `html-notes/` 目录内时生效，不影响外层 Obsidian 笔记。

## 读者背景

* Agent 工程师，熟悉 Python 和 TypeScript，有一定数据库基础。
* 跳过零基础铺垫，重点讲清和 Python / TS 或已有经验相比，真正不同在哪。

## 写笔记的硬要求

1. **说人话，讲本质，不留未解释概念与易误读语法**：用朴实、直接的话把原理和因果讲明白。禁用冠冕堂皇的大词、套话和 AI 黑话（如“哲学”“面向十年级演进”“结构性成本”“工程红利”“收口”“底层公理”等）。**写新章前先检查前章正文是否已经解释过本章要用的术语**（仅在默认折叠块里解释过不算正文已解释），凡是首次正式登场的新概念，必须在正文首次出现处用大白话 + Python / TS 对照讲透；首次引入新的声明或类型语法（如 `var 变量名 类型 = 初始值`、`[]元素类型`、`map[Key类型]Value类型`、`struct { ... }{ ... }`）时，先写出带中文槽位的模板并点破与 Python / TS 容易看错的符号位置，再在首个代码示例旁一一标注槽位。
2. **以最新技术为准，规范与代码实测核验**：以原书章节为骨架，书里过时的写法或旧版本限制一律按当前最新稳定版实践来写，并简短说明“原书之后的新变化”；凡涉及语法规则清单、编译期 vs 运行时差异、`nil` 边界行为时，须对照官方规范或用本机 `go doc` / `go run` 实测确认，禁止漏项或套用不准确的跨语言术语（如把 Go 切片/Map 统称“引用类型”）。
3. **讲清因果，不碎步罗列**：先讲为什么要这样设计、会带来什么结果或坑，再给代码和细节；章末用精炼的“写给 Python / TS 工程师：这一章真正新鲜的几件事”收尾。
4. **主线与旁支分层（按需折叠）**：正文只保留核心原理、对比和最小示例；**排错速查、概念补注、非主力平台细节、进阶/边缘用法、练习参考解答**等按需查看的内容，一律就近放入默认折叠的 `<details class="am-fold ...">`（`--troubleshoot` / `--note` / `--exercise`）与主线区分；`.am-callout` 只留给读主线时不能错过的关键警告或版本变化。
5. **模板与索引同步（统一文件夹导航架构）**：复用 `../assets/boot.js`（放在 `<head>` 里、样式表之前、**不加 `defer`**，负责在绘制前定好深浅色主题和侧栏收起状态）、`../assets/tutorial.css`、`../assets/tutorial.js` 与本专题的 `nav.js`。页面内如需额外样式，颜色一律用 `tutorial.css` 里的变量（如 `var(--s100)`、`var(--b600)`），不要写死色值，否则深色模式会出现浅底块；图片放大弹窗 `#diagram-view` 由 `tutorial.js` 自动生成，新页面无需手写；顶部 `reading-rule` 统一标明 `校准版本`。全站共用同一套可收起/展开的左侧文件夹导航（由 `tutorial.js` 按 `FOLDER_ORDER` 自动加载各目录 `nav.js` 渲染，默认折叠、当前页所在目录自动展开），右侧 hover 悬浮页内大纲由 `tutorial.js` 自动扫描 `section.lesson-section[id] > h3` 生成，页底 `#chapter-nav` 上下章链接也自动生成。新增章节只需新建本章 HTML 并在对应专题的 `nav.js` 追加一项（无需改动 `index.html` 或旧章节 HTML；仅新增全新目录时，在 `assets/tutorial.js` 的 `FOLDER_ORDER` 与 `index.html` 中登记该目录），并用 Python `HTMLParser` 校验标签闭合、确认所有 Go 代码块与 `Makefile` 命令行使用真实 Tab（`\t`）。

## 书籍清单与详细执行流程

写技术书逐章 HTML 笔记时（如《Learning Go》、关系型数据库书籍），先读取并执行 `../.agents/skills/html-book-notes/SKILL.md` 中的书目 PDF 路径与完整步骤。

## `agent/` 专题（Learn Agent）

* 内容迁移自 `learn-agent/docs/`（中文版，英文译本未迁入），保留原目录结构：`tutorial.html` 总目录、`modules/` 模块原理、`guides/` 专题导读、`reference/` 参考资料、`stages/` 阶段实践；图片在 `../assets/agent/`。侧栏分组沿用原教程侧栏，写在 `agent/nav.js` 的 `groups` 里（`collapsed: true` 的分组默认折叠）；`tutorial.js` 支持条目 `file` 带子目录、文件夹内多分组显示小标题。
* 续写或修改这些页面时，除本文件规则外，同时遵循该教程自带的写作规范 `agent/WRITING.md`；文中指向源码仓库的链接统一写成 `https://github.com/pillarliang/my-agent/blob/main/...`。
