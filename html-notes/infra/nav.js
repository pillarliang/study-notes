(() => {
  const nav = {
    id: 'infra',
    folderLabel: '基础设施',
    title: 'Infra 基础设施',
    subtitle: '分布式编排 · 限流容错 · 生产架构',
    homeHref: '../index.html',
    homeLabel: '← 返回笔记总书架',
    searchPlaceholder: '查找 Infra 专题',
    unitLabel: '篇',
    groups: [
      {
        title: '基础设施与分布式编排',
        items: [
          {
            file: 'temporal.html',
            title: 'Temporal：持久化工作流编排与 Plaud 生产全景',
          },
        ],
      },
    ],
  };

  window.NOTE_COLLECTIONS = window.NOTE_COLLECTIONS || {};
  window.NOTE_COLLECTIONS[nav.id] = nav;
  window.NOTE_NAV = nav;
})();
