# Reading — 网络文章台账

> 状态：`inbox` 待优化 · `unread` 待读 · `reading` 在读 · `read` 已读 · `promoted` 已沉淀进领域目录 · `archived` 已归档/略过

| 入库日期 | 领域 | 状态 | 优化版 / 落位笔记 | 原文 | 一句话核心 |
| --- | --- | --- | --- | --- | --- |
| 2026-12-16 | ai | `unread` | [[2026-12-Agent 记忆系统设计与实践指南\|Agent 记忆系统设计与实践指南]] | [原文](https://www.anthropic.com/research/components-of-agent-memory) | 界定 Agent 记忆边界，拆解四层存储架构、在线写入原则、四类离线 Dreaming 维护作业及落地权衡 |
| 2026-12-05 | ai | `unread` | [[2026-12-当 Agent 替你干活时，如何保持批判性思维\|当 Agent 替你干活时，如何保持批判性思维]] | [原文](https://x.com/addyosmani/status/2117512471930167377) | 警惕在 Agent 时代不知不觉放弃思考：先立假设、盯紧验证证据与隐性决策，干活可外包但责任不能 |
| 2026-06-08 | ai | `promoted` | [[How LLMs Actually Work\|LLM 究竟如何运作]] | [原文](https://www.0xkato.xyz/how-llms-actually-work/) | 从 Token、Embedding、Attention 到逐 Token 生成循环的直觉梳理（已落位 `AI/basic/`） |

---

> [!note]- 归档与 AI 优化约定（平时折叠，给 AI 执行用）
> **目录职责**
> - `reading/raw/`：网文原稿（只读不改），命名 `YYYY-MM-english-slug.md`。
> - `reading/digest/`：易读优化版，命名 `YYYY-MM-中文标题.md`。
> - 仅高价值主题按 [笔记生成规范](../笔记生成规范.md) 晋升进 `AI/`、`SE/`、`infra/`、`work/`。
>
> **AI 处理流程**（指令示例：“按 `reading/INDEX.md` 优化 `reading/raw/xxx.md`”）
> 1. 读 `raw/` 原文，在 `digest/` 生成易读中文版：开头放 `> [!abstract] 导读`（3 句话核心）；去翻译腔与冗长铺垫，重组清晰小节；保留关键英文术语与核心案例，冷门概念用 `> [!tip]` 补小知识卡。
> 2. `digest` frontmatter 写入：`title / source / author / published / created / domain / status: unread / raw: "[[原文文件名]]" / promoted_to / summary / tags: [clipping/digest, <domain>]`。
> 3. 回写 `raw` frontmatter：`lang / domain / status: optimized / digest: "[[优化版文件名]]" / tags: [clipping/raw]`（不动正文）。
> 4. 在本文件台账表格顶部追加一行记录。
>
> **domain 枚举**：`ai` · `se` · `infra` · `viewpoint` · `work` · `general`
