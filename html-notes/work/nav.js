(() => {
  const nav = {
    id: 'work',
    folderLabel: '生产复盘',
    title: 'Work 生产复盘',
    subtitle: 'Model Hub · 路由调度 · 故障治理',
    homeHref: '../index.html',
    homeLabel: '← 返回笔记总书架',
    searchPlaceholder: '查找 Work 专题',
    unitLabel: '篇',
    groups: [
      {
        title: '生产项目深度复盘',
        items: [
          {
            file: 'model-hub.html',
            title: 'Plaud Model Hub：统一大模型网关架构与容错全景',
          },
        ],
      },
    ],
  };

  window.NOTE_COLLECTIONS = window.NOTE_COLLECTIONS || {};
  window.NOTE_COLLECTIONS[nav.id] = nav;
  window.NOTE_NAV = nav;
})();
