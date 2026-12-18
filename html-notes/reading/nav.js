(() => {
  const nav = {
    id: 'reading',
    folderLabel: '精读译本',
    title: 'Reading 精读译本',
    subtitle: '思维方法 · 图解手册与长文译读',
    homeHref: '../index.html',
    homeLabel: '← 返回笔记总书架',
    searchPlaceholder: '查找精读译本',
    unitLabel: '篇',
    groups: [
      {
        title: '思维与学习方法',
        items: [
          {
            file: 'first-principles-thinking.html',
            title: '怎么用第一性原理解决任何问题',
          },
          {
            file: 'principles-of-learning-faster.html',
            title: '更快学习的原则',
          },
        ],
      },
    ],
  };

  window.NOTE_COLLECTIONS = window.NOTE_COLLECTIONS || {};
  window.NOTE_COLLECTIONS[nav.id] = nav;
  window.NOTE_NAV = nav;
})();
