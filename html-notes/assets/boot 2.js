// 在 <head> 中同步执行（不要加 defer）：页面绘制前先定好主题和侧栏收起状态，翻页时不闪。
(() => {
  const root = document.documentElement;
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const pref = read('study-notes:theme');
  const dark = pref === 'dark' || (pref !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.mode = dark ? 'dark' : 'light';
  if (read('study-notes:sidebar-collapsed') === '1' && matchMedia('(min-width:1001px)').matches) {
    root.classList.add('sidebar-collapsed');
  }
})();
