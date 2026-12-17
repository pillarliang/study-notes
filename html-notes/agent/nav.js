(() => {
  // 分组与顺序沿用 learn-agent 原侧栏；collapsed 的分组在侧栏里默认折叠
  const nav = {
    id: 'agent',
    folderLabel: 'Learn Agent',
    title: 'Learn Agent：通用 Agent / Harness 架构与实现',
    subtitle: '核心模块 · 可靠性 · 进阶扩展 · 阶段实践',
    homeHref: '../index.html',
    homeLabel: '← 返回笔记总书架',
    searchPlaceholder: '查找 Learn Agent 章节',
    unitLabel: '篇',
    groups: [
      {
        title: '开始阅读',
        items: [
          {
            file: 'tutorial.html',
            title: '开始阅读 · 系统模块全景',
          },
        ],
      },
      {
        title: '一、Harness 核心模块',
        items: [
          {
            file: 'modules/loop.html',
            title: 'Loop / Runner：控制一次任务怎样继续和停止',
          },
          {
            file: 'modules/model.html',
            title: 'Model：适配模型服务与通信协议',
          },
          {
            file: 'modules/tools.html',
            title: 'Tools：执行模型提出的工具调用',
          },
          {
            file: 'modules/policy.html',
            title: 'Policy：在执行前检查操作权限',
          },
          {
            file: 'modules/state.html',
            title: 'Session / State：管理会话与执行记录',
          },
          {
            file: 'modules/context.html',
            title: 'Context Manager：组织本次发给模型的内容',
          },
          {
            file: 'modules/interfaces.html',
            title: 'Interfaces：用户交互入口与实时通信协议',
          },
        ],
      },
      {
        title: '二、可靠性与工程质量',
        items: [
          {
            file: 'modules/recovery.html',
            title: 'Recovery：中断检查点、异常容错与安全恢复',
          },
          {
            file: 'modules/observability.html',
            title: 'Observability：运行时全链路观测与追踪',
          },
          {
            file: 'modules/evaluation.html',
            title: 'Evaluation：Agent 任务评测与沙箱断言',
          },
        ],
      },
      {
        title: '三、进阶能力与扩展',
        items: [
          {
            file: 'modules/memory.html',
            title: 'Memory：选择跨会话保留的知识',
          },
          {
            file: 'modules/extensions.html',
            title: 'Extensions：接入 Skills、Hooks 和外部工具',
          },
          {
            file: 'modules/orchestration.html',
            title: 'Orchestration：安排多个 Agent 分工与协作',
          },
        ],
      },
      {
        title: '四、前沿探索与架构参考',
        items: [
          {
            file: 'reference/super-agent-design.html',
            title: 'Super-agent 设计探索：迈向更自主的 Agent 系统',
          },
          {
            file: 'reference/architecture-agent-harness.html',
            title: '当前最小骨架与未来模块蓝图',
          },
          {
            file: 'reference/research.html',
            title: '方案依据：源码样本与官方资料',
          },
          {
            file: 'reference/validation.html',
            title: '本地检查与验证范围',
          },
          {
            file: 'reference/glossary.html',
            title: '术语与图例',
          },
        ],
      },
      {
        title: '📁 专题导读（原侧栏未列出）',
        collapsed: true,
        items: [
          {
            file: 'guides/long-tasks.html',
            title: '长任务与知识复用专题导读',
          },
          {
            file: 'guides/reliable-execution.html',
            title: '可靠执行与隔离',
          },
          {
            file: 'guides/extensions.html',
            title: '扩展与编排',
          },
          {
            file: 'modules/quality.html',
            title: 'Quality：观测与评测（系统解耦导读）',
          },
        ],
      },
      {
        title: '📁 实践演进档案（阶段 0–8）',
        collapsed: true,
        items: [
          {
            file: 'stages/stage-0.html',
            title: '阶段 0：跑通独立的最小 Agent Loop',
          },
          {
            file: 'stages/stage-1.html',
            title: '阶段 1：拆分单文件，定义模块接口',
          },
          {
            file: 'stages/stage-2.html',
            title: '阶段 2：用 Policy 控制动作权限',
          },
          {
            file: 'stages/stage-3.html',
            title: '阶段 3：会话与记录',
          },
          {
            file: 'stages/stage-4.html',
            title: '阶段 4：上下文管理与预算',
          },
          {
            file: 'stages/stage-5.html',
            title: '阶段 5：用 Memory 跨会话复用项目知识',
          },
          {
            file: 'stages/stage-6.html',
            title: '阶段 6：长任务支撑：大输出暂存与历史摘要',
          },
          {
            file: 'stages/stage-7.html',
            title: '阶段 7：中断后怎样安全继续',
          },
          {
            file: 'stages/stage-8.html',
            title: '阶段 8：按需求增加入口、扩展与编排',
          },
        ],
      },
    ],
  };

  window.NOTE_COLLECTIONS = window.NOTE_COLLECTIONS || {};
  window.NOTE_COLLECTIONS[nav.id] = nav;
  window.NOTE_NAV = nav;
})();
