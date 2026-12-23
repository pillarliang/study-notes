(() => {
  const nav = {
    id: 'tools',
    folderLabel: '工具配置',
    title: 'Tools 工具与配置',
    subtitle: '编辑器配置 · 插件清单 · 换机速配',
    homeHref: '../index.html',
    homeLabel: '← 返回笔记总书架',
    searchPlaceholder: '查找 Tools 配置',
    unitLabel: '篇',
    groups: [
      {
        title: '编辑器与开发环境',
        items: [
          {
            file: 'tools-and-setup.html',
            title: '配置与工具',
          },
        ],
      },
    ],
  };

  window.NOTE_COLLECTIONS = window.NOTE_COLLECTIONS || {};
  window.NOTE_COLLECTIONS[nav.id] = nav;
  window.NOTE_NAV = nav;
})();
