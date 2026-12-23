(() => {
  const isEn = document.documentElement.lang.toLowerCase().startsWith('en');
  const narrowLayout = matchMedia('(max-width:1000px)');
  const canHover = matchMedia('(hover:hover) and (pointer:fine)');

  const FOLDER_ORDER = ['go', 'agent', 'infra', 'work', 'reading', 'tools'];
  const SIDEBAR_STORAGE_KEY = 'study-notes:sidebar-collapsed';
  const THEME_STORAGE_KEY = 'study-notes:theme';
  const LAST_READ_KEY = 'study-notes:last';
  const POS_KEY_PREFIX = 'study-notes:pos:';
  const initialNavId = window.NOTE_NAV?.id || '';

  const readStorage = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const writeStorage = (key, value) => {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Ignore storage failures under restricted file:// or private browsing contexts.
    }
  };

  const readJSON = (key) => {
    try {
      return JSON.parse(readStorage(key) || 'null');
    } catch {
      return null;
    }
  };

  // ── 0. 深色 / 浅色主题（boot.js 已在绘制前设好，这里兜底并负责切换） ──────────
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const themePref = () => {
    const v = readStorage(THEME_STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  };
  const applyTheme = (animate = false) => {
    const pref = themePref();
    const dark = pref === 'dark' || (pref === 'auto' && systemDark.matches);
    const root = document.documentElement;
    if (animate) {
      root.classList.add('theme-switching');
      setTimeout(() => root.classList.remove('theme-switching'), 260);
    }
    root.dataset.mode = dark ? 'dark' : 'light';
    for (const btn of document.querySelectorAll('.theme-toggle')) {
      btn.dataset.pref = pref;
      const label = isEn
        ? { auto: 'Theme: follow system', light: 'Theme: light', dark: 'Theme: dark' }[pref]
        : { auto: '主题：跟随系统（点击切换）', light: '主题：浅色（点击切换）', dark: '主题：深色（点击切换）' }[pref];
      btn.title = label;
      btn.setAttribute('aria-label', label);
    }
  };
  applyTheme();
  systemDark.addEventListener('change', () => applyTheme(true));
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_STORAGE_KEY) applyTheme(true);
  });

  // 轻提示条：回到上次位置、复制链接等
  let toastEl = null;
  let toastTimer = null;
  const showToast = (text, action) => {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'sn-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.append(toastEl);
    }
    const span = document.createElement('span');
    span.textContent = text;
    toastEl.replaceChildren(span);
    if (action) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label;
      btn.addEventListener('click', () => {
        action.onClick();
        toastEl.classList.remove('is-visible');
      });
      toastEl.append(btn);
    }
    requestAnimationFrame(() => toastEl.classList.add('is-visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), action ? 5200 : 1800);
  };

  const getPathSegments = (pathname) =>
    (pathname || '')
      .split('/')
      .filter(Boolean)
      .map((seg) => {
        try {
          return decodeURIComponent(seg);
        } catch {
          return seg;
        }
      });

  const resolveRootPrefix = () => {
    for (const s of document.querySelectorAll('script[src]')) {
      const src = s.getAttribute('src') || '';
      const idx = src.indexOf('assets/tutorial.js');
      if (idx >= 0) return src.slice(0, idx);
    }
    return document.body.classList.contains('shelf-page') ? '' : '../';
  };

  const createIcon = (viewBox, paths, className) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (className) svg.setAttribute('class', className);
    svg.innerHTML = paths;
    return svg;
  };

  const rootPrefix = resolveRootPrefix();
  // 条目 file 可以带子目录（如 agent/modules/loop.html），所以按完整路径判断「是不是当前页」，不能只比文件名
  const herePath = getPathSegments(location.pathname).join('/');
  const isCurrentItem = (folderId, item) =>
    getPathSegments(new URL(`${rootPrefix}${folderId}/${item.file}`, location.href).pathname).join('/') === herePath;
  const isShelfPage = document.body.classList.contains('shelf-page');
  const isTodoPage = document.body.classList.contains('todo-page');
  const homeHref = isShelfPage ? '#overview' : `${rootPrefix}index.html`;
  const todoHref = isTodoPage ? '#todo-top' : `${rootPrefix}todo.html`;

  // ── 1. 左侧栏整体收起 / 展开控制（桌面端，持久化状态） ────────────────────
  const sidebarEl = document.querySelector('.sidebar');
  const menu = document.getElementById('chapter-menu');

  const syncMenu = () => {
    if (menu) menu.open = !narrowLayout.matches;
    if (sidebarEl) {
      const collapsed = document.documentElement.classList.contains('sidebar-collapsed');
      sidebarEl.inert = collapsed && !narrowLayout.matches;
    }
  };

  if (sidebarEl) {
    let brand = sidebarEl.querySelector('.brand');
    if (brand) {
      brand.setAttribute('href', homeHref);
      const small = document.createElement('small');
      small.textContent = isEn ? 'Personal Tech Notes · HTML' : '个人技术知识库 · HTML 阅读版';
      brand.replaceChildren(document.createTextNode('Study Notes'), small);
    }

    let head = sidebarEl.querySelector('.sidebar-head');
    if (!head) {
      head = document.createElement('div');
      head.className = 'sidebar-head';
      if (brand) {
        brand.before(head);
        head.append(brand);
      } else {
        sidebarEl.prepend(head);
      }
    }

    let collapseBtn = document.getElementById('sidebar-collapse');
    if (!collapseBtn) {
      collapseBtn = document.createElement('button');
      collapseBtn.type = 'button';
      collapseBtn.id = 'sidebar-collapse';
      collapseBtn.className = 'sidebar-toggle';
      collapseBtn.setAttribute('aria-label', isEn ? 'Collapse sidebar' : '收起左侧目录');
      collapseBtn.title = isEn ? 'Collapse sidebar ( [ )' : '收起左侧目录（快捷键 [ ）';
      collapseBtn.append(
        createIcon(
          '0 0 24 24',
          '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>'
        )
      );
      head.append(collapseBtn);
    }

    let tools = head.querySelector('.sidebar-tools');
    if (!tools) {
      tools = document.createElement('div');
      tools.className = 'sidebar-tools';
      collapseBtn.before(tools);
      tools.append(collapseBtn);
    }

    if (!document.getElementById('theme-toggle')) {
      const themeBtn = document.createElement('button');
      themeBtn.type = 'button';
      themeBtn.id = 'theme-toggle';
      themeBtn.className = 'sidebar-toggle theme-toggle';
      themeBtn.append(
        createIcon(
          '0 0 24 24',
          '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
          'icon-light'
        ),
        createIcon('0 0 24 24', '<path d="M20.99 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.78 9.79z"/>', 'icon-dark'),
        createIcon(
          '0 0 24 24',
          '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
          'icon-auto'
        )
      );
      themeBtn.addEventListener('click', () => {
        // 循环：跟随系统 → 浅色 → 深色 → 跟随系统
        const next = { auto: 'light', light: 'dark', dark: 'auto' }[themePref()];
        writeStorage(THEME_STORAGE_KEY, next === 'auto' ? null : next);
        applyTheme(true);
      });
      tools.prepend(themeBtn);
      applyTheme();
    }

    const menuSummary = menu?.querySelector(':scope > summary');
    if (menuSummary) {
      menuSummary.replaceChildren(
        createIcon('0 0 24 24', '<path d="M4 6h16M4 12h16M4 18h10"/>'),
        document.createTextNode(isEn ? 'Contents' : '目录')
      );
      const svg = menuSummary.querySelector('svg');
      svg.setAttribute('width', '16');
      svg.setAttribute('height', '16');
    }

    let expandBtn = document.getElementById('sidebar-expand');
    if (!expandBtn) {
      expandBtn = document.createElement('button');
      expandBtn.type = 'button';
      expandBtn.id = 'sidebar-expand';
      expandBtn.className = 'sidebar-expand-btn';
      expandBtn.setAttribute('aria-label', isEn ? 'Expand sidebar' : '展开左侧目录');
      expandBtn.title = isEn ? 'Expand sidebar ( [ )' : '展开左侧目录（快捷键 [ ）';
      expandBtn.append(
        createIcon(
          '0 0 24 24',
          '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>'
        )
      );
      document.body.append(expandBtn);
    }

    const setSidebarCollapsed = (collapsed, persist = true) => {
      document.documentElement.classList.toggle('sidebar-collapsed', collapsed);
      collapseBtn.setAttribute('aria-expanded', String(!collapsed));
      expandBtn.setAttribute('aria-expanded', String(!collapsed));
      sidebarEl.inert = collapsed && !narrowLayout.matches;
      if (persist) writeStorage(SIDEBAR_STORAGE_KEY, collapsed ? '1' : '0');
    };

    setSidebarCollapsed(readStorage(SIDEBAR_STORAGE_KEY) === '1', false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.add('sidebar-ready');
      });
    });

    collapseBtn.addEventListener('click', () => setSidebarCollapsed(true));
    expandBtn.addEventListener('click', () => setSidebarCollapsed(false));

    document.addEventListener('keydown', (e) => {
      if (narrowLayout.matches || e.key !== '[' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      const collapsed = document.documentElement.classList.contains('sidebar-collapsed');
      setSidebarCollapsed(!collapsed);
    });
  }

  narrowLayout.addEventListener('change', syncMenu);
  syncMenu();

  // ── 2. 加载全站文件夹清单并渲染统一左侧文件夹导航 ──────────────────────────
  const loadScriptOnce = (src) =>
    new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.append(script);
    });

  const ensureAllCollections = async () => {
    const existing = window.NOTE_COLLECTIONS || {};
    const missing = FOLDER_ORDER.filter((id) => !existing[id]);
    if (missing.length) {
      await Promise.all(missing.map((id) => loadScriptOnce(`${rootPrefix}${id}/nav.js`)));
    }
    return window.NOTE_COLLECTIONS || {};
  };

  const syncShelfCards = (collections) => {
    for (const el of document.querySelectorAll('[data-collection]')) {
      const id = el.dataset.collection;
      const col = collections[id];
      if (!col || !Array.isArray(col.groups)) continue;
      const items = col.groups.flatMap((g) => g.items || []);
      if (!items.length) continue;

      const unit = col.unitLabel || (isEn ? 'items' : '篇');
      const first = items[0];
      const last = items[items.length - 1];

      if (el.matches('a[data-collection-start]')) {
        el.setAttribute('href', `${rootPrefix}${id}/${first.file}`);
      }

      const badgeEl = el.querySelector('[data-collection-badge]');
      if (badgeEl) {
        badgeEl.textContent = `${items.length} ${unit}`;
      }

      const countEl = el.querySelector('[data-collection-count]');
      if (countEl) {
        countEl.textContent = isEn ? `${items.length} ${unit}` : `已收录 ${items.length} ${unit}`;
      }

      const startLink = el.querySelector('[data-collection-start]');
      if (startLink) startLink.setAttribute('href', `${rootPrefix}${id}/${first.file}`);

      const titleLink = el.querySelector('[data-collection-title-link]');
      if (titleLink) titleLink.setAttribute('href', `${rootPrefix}${id}/${first.file}`);

      const latestLink = el.querySelector('[data-collection-latest-link]');
      if (latestLink) {
        latestLink.setAttribute('href', `${rootPrefix}${id}/${last.file}`);
        latestLink.textContent = last.title;
      }

      const continueBtn = el.querySelector('[data-collection-continue]');
      if (continueBtn) {
        if (items.length > 1) {
          continueBtn.setAttribute('href', `${rootPrefix}${id}/${last.file}`);
          continueBtn.hidden = false;
        } else {
          continueBtn.hidden = true;
        }
      }
    }
  };

  const initNavigation = async () => {
    const collections = await ensureAllCollections();
    syncShelfCards(collections);

    const orderedIds = [
      ...FOLDER_ORDER.filter((id) => collections[id]),
      ...Object.keys(collections).filter((id) => !FOLDER_ORDER.includes(id)),
    ];

    const segments = getPathSegments(location.pathname);
    const parentDir = segments[segments.length - 2] || '';

    let activeFolderId = '';
    if (!isShelfPage && !isTodoPage) {
      if (parentDir && collections[parentDir]) {
        activeFolderId = parentDir;
      } else if (initialNavId && collections[initialNavId]) {
        activeFolderId = initialNavId;
      } else {
        for (const id of orderedIds) {
          const items = (collections[id].groups || []).flatMap((g) => g.items || []);
          if (items.some((it) => isCurrentItem(id, it))) {
            activeFolderId = id;
            break;
          }
        }
      }
    }

    const navEl = document.getElementById('sidebar-nav') || document.getElementById('shelf-nav');
    const searchInput = document.getElementById('chapter-search');
    const countEl = document.getElementById('search-count');

    if (searchInput) {
      searchInput.placeholder = isEn ? 'Search notes or folders' : '查找笔记或目录';
    }

    if (navEl && orderedIds.length) {
      navEl.setAttribute('aria-label', isEn ? 'Notes directory' : '笔记文件夹目录');
      const frag = document.createDocumentFragment();

      const homeLink = document.createElement('a');
      homeLink.className = 'chapter-link nav-home-link';
      homeLink.href = homeHref;
      homeLink.append(
        createIcon(
          '0 0 24 24',
          '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
        ),
        document.createTextNode(isEn ? 'Overview' : '书架总览')
      );
      if (isShelfPage) {
        homeLink.classList.add('active');
        homeLink.setAttribute('aria-current', 'page');
      }
      homeLink.addEventListener('click', () => {
        if (narrowLayout.matches && menu) menu.open = false;
      });
      frag.append(homeLink);

      const todoLink = document.createElement('a');
      todoLink.className = 'chapter-link nav-home-link nav-todo-link';
      todoLink.href = todoHref;
      todoLink.append(
        createIcon(
          '0 0 24 24',
          '<rect x="3" y="5" width="6" height="6" rx="1"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>'
        ),
        document.createTextNode(isEn ? 'Study Todo' : '学习待办')
      );
      if (isTodoPage) {
        todoLink.classList.add('active');
        todoLink.setAttribute('aria-current', 'page');
      }
      todoLink.addEventListener('click', () => {
        if (narrowLayout.matches && menu) menu.open = false;
      });
      frag.append(todoLink);

      const sectionLabel = document.createElement('div');
      sectionLabel.className = 'nav-section-label';
      sectionLabel.textContent = isEn ? 'FOLDERS' : '笔记目录';
      frag.append(sectionLabel);

      const folderEntries = [];

      for (const folderId of orderedIds) {
        const col = collections[folderId];
        const items = (col.groups || []).flatMap((g) => g.items || []);
        if (!items.length) continue;

        const hasActive = !isShelfPage && activeFolderId === folderId;
        const folderEl = document.createElement('div');
        folderEl.className = 'nav-folder';
        folderEl.dataset.folder = folderId;
        if (hasActive) folderEl.classList.add('has-active', 'is-open');

        const panelId = `nav-folder-${folderId}`;
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'nav-folder-toggle';
        toggleBtn.setAttribute('aria-expanded', String(hasActive));
        toggleBtn.setAttribute('aria-controls', panelId);

        const chevron = createIcon('0 0 16 16', '<path d="m6 4 4 4-4 4"/>', 'nav-folder-chevron');
        const folderIcon = createIcon(
          '0 0 16 16',
          '<path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h3l1.5 1.5h4.5A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z"/>',
          'nav-folder-icon'
        );
        const nameSpan = document.createElement('span');
        nameSpan.className = 'nav-folder-name';
        nameSpan.textContent = folderId;

        const subSpan = document.createElement('span');
        subSpan.className = 'nav-folder-sub';
        subSpan.textContent = col.folderLabel || col.title || '';

        const badge = document.createElement('span');
        badge.className = 'chapter-badge';
        badge.textContent = String(items.length);

        toggleBtn.append(chevron, folderIcon, nameSpan, subSpan, badge);

        const panel = document.createElement('div');
        panel.className = 'nav-folder-panel';
        panel.id = panelId;
        panel.inert = !hasActive;

        const panelInner = document.createElement('div');
        panelInner.className = 'nav-folder-panel-inner';

        const itemsBox = document.createElement('div');
        itemsBox.className = 'nav-folder-items';

        const itemEntries = [];
        const groupEntries = [];
        const groups = (col.groups || []).filter((g) => (g.items || []).length);
        const showGroups = groups.length > 1;
        for (const group of groups) {
          // 多分组的文件夹（如 agent/）按分组显示小标题；collapsed 分组默认折叠，含当前页时自动展开
          let box = itemsBox;
          let groupEl = null;
          if (showGroups) {
            const hasCurrent = hasActive && group.items.some((it) => isCurrentItem(folderId, it));
            if (group.collapsed) {
              groupEl = document.createElement('details');
              groupEl.className = 'nav-subgroup';
              groupEl.open = hasCurrent;
              const summary = document.createElement('summary');
              summary.className = 'nav-subgroup-title';
              summary.textContent = group.title;
              groupEl.append(summary);
            } else {
              groupEl = document.createElement('div');
              groupEl.className = 'nav-subgroup';
              const title = document.createElement('div');
              title.className = 'nav-subgroup-title';
              title.textContent = group.title;
              groupEl.append(title);
            }
            itemsBox.append(groupEl);
            box = groupEl;
            groupEntries.push({
              el: groupEl,
              defaultOpen: groupEl.open,
              text: group.title.toLowerCase(),
              items: [],
            });
          }
          for (const item of group.items) {
            const link = document.createElement('a');
            link.className = 'chapter-link nav-folder-item';
            link.href = `${rootPrefix}${folderId}/${item.file}`;
            link.dataset.navFile = item.file;
            link.textContent = item.title;
            if (hasActive && isCurrentItem(folderId, item)) {
              link.classList.add('active');
              link.setAttribute('aria-current', 'page');
            }
            link.addEventListener('click', () => {
              if (narrowLayout.matches && menu) menu.open = false;
            });
            box.append(link);
            const itemEntry = {
              el: link,
              text: `${item.title} ${item.file}`.toLowerCase(),
            };
            itemEntries.push(itemEntry);
            if (showGroups) groupEntries[groupEntries.length - 1].items.push(itemEntry);
          }
        }

        panelInner.append(itemsBox);
        panel.append(panelInner);
        folderEl.append(toggleBtn, panel);
        frag.append(folderEl);

        const entry = {
          id: folderId,
          el: folderEl,
          toggleBtn,
          badgeEl: badge,
          panelEl: panel,
          isOpen: hasActive,
          manualOpen: hasActive,
          folderText: `${folderId} ${col.folderLabel || ''} ${col.title || ''} ${col.subtitle || ''}`.toLowerCase(),
          items: itemEntries,
          groups: groupEntries,
        };

        const setFolderOpen = (open, updateManual = true) => {
          entry.isOpen = open;
          if (updateManual) entry.manualOpen = open;
          folderEl.classList.toggle('is-open', open);
          toggleBtn.setAttribute('aria-expanded', String(open));
          panel.inert = !open;
        };
        entry.setOpen = setFolderOpen;

        toggleBtn.addEventListener('click', () => {
          setFolderOpen(!entry.isOpen, true);
        });

        folderEntries.push(entry);
      }

      navEl.replaceChildren(frag);

      // 左侧跨目录搜索过滤（搜索时自动展开命中文件夹，清空后恢复原折叠状态）
      if (searchInput && countEl) {
        searchInput.addEventListener('input', () => {
          const term = searchInput.value.trim().toLowerCase();
          if (!term) {
            for (const entry of folderEntries) {
              entry.el.hidden = false;
              entry.badgeEl.textContent = String(entry.items.length);
              entry.setOpen(entry.manualOpen, false);
              for (const item of entry.items) item.el.hidden = false;
              for (const g of entry.groups) {
                g.el.hidden = false;
                if (g.el.tagName === 'DETAILS') g.el.open = g.defaultOpen;
              }
            }
            countEl.textContent = '';
            return;
          }

          let found = 0;
          for (const entry of folderEntries) {
            const folderMatched = entry.folderText.includes(term);
            let folderHits = 0;
            for (const item of entry.items) {
              const matched = folderMatched || item.text.includes(term);
              item.el.hidden = !matched;
              if (matched) {
                folderHits++;
                found++;
              }
            }
            for (const g of entry.groups) {
              const groupMatched = g.text.includes(term);
              if (groupMatched) {
                for (const item of g.items) {
                  if (item.el.hidden) {
                    item.el.hidden = false;
                    folderHits++;
                    found++;
                  }
                }
              }
              const visible = g.items.some((item) => !item.el.hidden);
              g.el.hidden = !visible;
              if (g.el.tagName === 'DETAILS') g.el.open = visible;
            }
            entry.el.hidden = folderHits === 0;
            entry.badgeEl.textContent = String(folderHits);
            entry.setOpen(folderHits > 0, false);
          }

          countEl.textContent = isEn ? `${found} matching items` : `${found} 个匹配项`;
        });
      }
    }

    // 底部上一章 / 回到顶部 / 下一章（同目录内线性串联）
    const activeCol = !isShelfPage && activeFolderId ? collections[activeFolderId] : null;
    const chapterNavEl = document.getElementById('chapter-nav') || document.querySelector('nav.chapter-nav');
    if (activeCol && chapterNavEl) {
      const flatItems = (activeCol.groups || []).flatMap((g) => g.items || []);
      if (flatItems.length) {
        const idx = flatItems.findIndex((it) => isCurrentItem(activeFolderId, it));
        const navFrag = document.createDocumentFragment();

        const prevLink = document.createElement('a');
        if (idx > 0) {
          const prev = flatItems[idx - 1];
          prevLink.href = `${rootPrefix}${activeFolderId}/${prev.file}`;
          prevLink.textContent = `← ${activeCol.unitLabel === '章' ? '上一章' : '上一篇'}：${prev.title}`;
        } else {
          prevLink.href = `${rootPrefix}index.html`;
          prevLink.textContent = activeCol.homeLabel || '← 返回笔记总书架';
        }
        navFrag.append(prevLink);

        const topLink = document.createElement('a');
        topLink.href = '#top';
        topLink.textContent = isEn ? 'Back to top ↑' : '回到本页顶部 ↑';
        topLink.addEventListener('click', (e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        navFrag.append(topLink);

        if (idx >= 0 && idx < flatItems.length - 1) {
          const next = flatItems[idx + 1];
          const nextLink = document.createElement('a');
          nextLink.href = `${rootPrefix}${activeFolderId}/${next.file}`;
          nextLink.textContent = `${activeCol.unitLabel === '章' ? '下一章' : '下一篇'}：${next.title} →`;
          navFrag.append(nextLink);
        } else if (activeCol.upcoming) {
          const upcoming = document.createElement('span');
          upcoming.className = 'chapter-nav-muted';
          upcoming.textContent = `待更新：${activeCol.upcoming}`;
          navFrag.append(upcoming);
        }

        chapterNavEl.replaceChildren(navFrag);
      }
    }

    // 记录「上次读到哪一篇」，书架首页据此显示继续阅读入口
    if (activeCol) {
      const item = (activeCol.groups || [])
        .flatMap((g) => g.items || [])
        .find((it) => isCurrentItem(activeFolderId, it));
      if (item) {
        const rec = JSON.stringify({ folder: activeFolderId, file: item.file, title: item.title, t: Date.now() });
        writeStorage(LAST_READ_KEY, rec);
        writeStorage(`${LAST_READ_KEY}:${activeFolderId}`, rec);
      }
    }
    if (isShelfPage) renderShelfResume(collections);
  };

  const timeAgo = (t) => {
    const min = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (isEn) {
      if (min < 60) return `${min || 1} min ago`;
      if (min < 1440) return `${Math.round(min / 60)} h ago`;
      return `${Math.round(min / 1440)} d ago`;
    }
    if (min < 60) return `${min || 1} 分钟前`;
    if (min < 1440) return `${Math.round(min / 60)} 小时前`;
    return `${Math.round(min / 1440)} 天前`;
  };

  const findItem = (collections, rec) => {
    if (!rec || !collections[rec.folder]) return null;
    return (collections[rec.folder].groups || [])
      .flatMap((g) => g.items || [])
      .find((it) => it.file === rec.file);
  };

  const renderShelfResume = (collections) => {
    const last = readJSON(LAST_READ_KEY);
    const lastItem = findItem(collections, last);
    const hero = document.querySelector('.shelf-hero');
    if (hero && lastItem && !hero.querySelector('.shelf-resume')) {
      const box = document.createElement('div');
      box.className = 'shelf-resume';
      const label = document.createElement('span');
      label.textContent = isEn ? 'Continue reading:' : '继续上次阅读：';
      const link = document.createElement('a');
      link.href = `${rootPrefix}${last.folder}/${lastItem.file}`;
      link.textContent = `${lastItem.title} →`;
      const when = document.createElement('small');
      when.textContent = `${last.folder} · ${timeAgo(last.t)}`;
      box.append(label, link, when);
      hero.append(box);
    }
    for (const card of document.querySelectorAll('.shelf-card[data-collection]')) {
      const id = card.dataset.collection;
      const rec = readJSON(`${LAST_READ_KEY}:${id}`);
      const item = findItem(collections, rec);
      const actions = card.querySelector('.shelf-card-actions');
      if (!item || !actions || card.querySelector('.shelf-card-resume')) continue;
      const line = document.createElement('div');
      line.className = 'shelf-card-resume';
      const link = document.createElement('a');
      link.href = `${rootPrefix}${id}/${item.file}`;
      link.textContent = item.title;
      line.append(document.createTextNode(isEn ? 'Last read: ' : '上次读到：'), link, document.createTextNode(` · ${timeAgo(rec.t)}`));
      actions.before(line);
    }
  };

  void initNavigation();

  // ── 3. 右侧 Hover 悬浮页内大纲（自动提取 section.lesson-section > h3） ────
  const lessonSections = [...document.querySelectorAll('section.lesson-section[id]')]
    .map((el) => {
      const h3 = el.querySelector(':scope > h3');
      if (!h3) return null;
      return { id: el.id, el, title: h3.textContent.trim() };
    })
    .filter(Boolean);

  if (lessonSections.length >= 2) {
    const aside = document.createElement('aside');
    aside.className = 'float-toc';
    aside.setAttribute('aria-label', isEn ? 'On this page' : '本页目录');

    const trigger = document.createElement('button');
    trigger.className = 'float-toc-trigger';
    trigger.type = 'button';
    trigger.setAttribute('aria-label', isEn ? 'Open page outline' : '展开本页目录');
    trigger.setAttribute('aria-expanded', 'false');

    const panel = document.createElement('div');
    panel.className = 'float-toc-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', isEn ? 'Page outline' : '本页小节导航');

    const head = document.createElement('div');
    head.className = 'float-toc-head';
    const label = document.createElement('span');
    label.className = 'float-toc-label';
    label.textContent = isEn ? 'ON THIS PAGE' : '本页目录';
    const progress = document.createElement('span');
    progress.className = 'float-toc-progress';
    progress.textContent = `1 / ${lessonSections.length}`;
    head.append(label, progress);

    const list = document.createElement('nav');
    list.className = 'float-toc-list';

    const bars = [];
    const links = [];

    for (const sec of lessonSections) {
      const bar = document.createElement('span');
      bar.className = 'float-toc-bar';
      bar.dataset.target = sec.id;
      trigger.append(bar);
      bars.push(bar);

      const link = document.createElement('a');
      link.className = 'float-toc-link';
      link.href = `#${sec.id}`;
      link.dataset.target = sec.id;
      link.textContent = sec.title;
      list.append(link);
      links.push(link);
    }

    const foot = document.createElement('div');
    foot.className = 'float-toc-foot';
    const backTop = document.createElement('a');
    backTop.className = 'float-toc-top';
    backTop.href = '#top';
    backTop.textContent = isEn ? '↑ Back to top' : '↑ 回到顶部';
    backTop.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (narrowLayout.matches) setOpen(false);
    });
    foot.append(backTop);

    panel.append(head, list, foot);
    aside.append(trigger, panel);
    document.body.append(aside);

    let closeTimer = null;
    const setOpen = (open) => {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      aside.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
    };

    const scheduleClose = () => {
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(() => setOpen(false), 180);
    };

    aside.addEventListener('mouseenter', () => {
      if (canHover.matches && !narrowLayout.matches) setOpen(true);
    });
    aside.addEventListener('mouseleave', () => {
      if (canHover.matches && !narrowLayout.matches) scheduleClose();
    });
    aside.addEventListener('focusin', (e) => {
      if (e.target && e.target.matches(':focus-visible')) setOpen(true);
    });
    aside.addEventListener('focusout', (e) => {
      if (!aside.contains(e.relatedTarget)) scheduleClose();
    });

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!aside.classList.contains('is-open'));
    });

    document.addEventListener('click', (e) => {
      if (aside.classList.contains('is-open') && !aside.contains(e.target)) {
        setOpen(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && aside.classList.contains('is-open')) {
        setOpen(false);
      }
    });

    let activeIdx = -1;
    const setActive = (idx) => {
      if (idx === activeIdx || idx < 0 || idx >= lessonSections.length) return;
      activeIdx = idx;
      for (let i = 0; i < lessonSections.length; i++) {
        const on = i === idx;
        bars[i].classList.toggle('active', on);
        links[i].classList.toggle('active', on);
        if (on) links[i].setAttribute('aria-current', 'location');
        else links[i].removeAttribute('aria-current');
      }
      progress.textContent = `${idx + 1} / ${lessonSections.length}`;
      if (aside.classList.contains('is-open')) {
        links[idx].scrollIntoView({ block: 'nearest' });
      }
    };

    for (let i = 0; i < links.length; i++) {
      links[i].addEventListener('click', () => {
        setActive(i);
        if (narrowLayout.matches) setOpen(false);
      });
    }

    const computeActive = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom) {
        setActive(lessonSections.length - 1);
        return;
      }
      const threshold = 130;
      let idx = 0;
      for (let i = 0; i < lessonSections.length; i++) {
        if (lessonSections[i].el.getBoundingClientRect().top <= threshold) {
          idx = i;
        } else {
          break;
        }
      }
      setActive(idx);
    };

    let rafPending = false;
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        computeActive();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('hashchange', () => {
      const id = (location.hash || '').slice(1);
      const found = lessonSections.findIndex((s) => s.id === id);
      if (found >= 0) setActive(found);
      else computeActive();
    });

    const initialHash = (location.hash || '').slice(1);
    const initialIdx = lessonSections.findIndex((s) => s.id === initialHash);
    if (initialIdx >= 0) setActive(initialIdx);
    else computeActive();
  }

  // 小节标题锚点：悬停出现「#」，点击更新地址栏并复制本节链接
  for (const sec of lessonSections) {
    const h3 = sec.el.querySelector(':scope > h3');
    if (!h3 || h3.querySelector('.heading-anchor')) continue;
    const anchor = document.createElement('a');
    anchor.className = 'heading-anchor';
    anchor.href = `#${sec.id}`;
    anchor.textContent = '#';
    anchor.setAttribute('aria-label', isEn ? `Copy link to “${sec.title}”` : `复制本节链接：${sec.title}`);
    anchor.addEventListener('click', async (e) => {
      e.preventDefault();
      history.replaceState(null, '', `#${sec.id}`);
      sec.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      try {
        await navigator.clipboard.writeText(location.href);
        showToast(isEn ? 'Link copied' : '已复制本节链接');
      } catch {
        showToast(isEn ? 'Link is in the address bar' : '本节链接已写入地址栏');
      }
    });
    h3.append(anchor);
  }

  // ── 4. 架构图弹窗放大查看（页面未手写 dialog 时自动生成） ─────────────────
  if (!document.getElementById('diagram-view') && document.querySelector('figure.am-diagram')) {
    const dlg = document.createElement('dialog');
    dlg.id = 'diagram-view';
    dlg.setAttribute('aria-labelledby', 'diagram-title');
    const bar = document.createElement('div');
    bar.className = 'dialog-bar';
    const titleSpan = document.createElement('span');
    titleSpan.id = 'diagram-title';
    titleSpan.textContent = isEn ? 'Diagram' : '图示';
    const btns = document.createElement('div');
    const sizeBtn = document.createElement('button');
    sizeBtn.id = 'diagram-size';
    sizeBtn.type = 'button';
    sizeBtn.textContent = isEn ? 'Actual size' : '原始尺寸';
    const closeBtn = document.createElement('button');
    closeBtn.id = 'diagram-close';
    closeBtn.type = 'button';
    closeBtn.textContent = isEn ? 'Close' : '关闭';
    btns.append(sizeBtn, closeBtn);
    bar.append(titleSpan, btns);
    const cv = document.createElement('div');
    cv.id = 'diagram-canvas';
    cv.className = 'diagram-canvas';
    dlg.append(bar, cv);
    document.body.append(dlg);
  }
  const dialog = document.getElementById('diagram-view');
  const canvas = document.getElementById('diagram-canvas');
  if (dialog && canvas) {
    const closeDialog = () => dialog.close();
    // Esc 关闭同样会触发 close，统一在这里清空画布、释放克隆出来的大图
    dialog.addEventListener('close', () => canvas.replaceChildren());
    document.getElementById('diagram-close')?.addEventListener('click', closeDialog);
    document.getElementById('diagram-size')?.addEventListener('click', (e) => {
      const actual = canvas.classList.toggle('actual');
      e.target.textContent = actual
        ? isEn
          ? 'Fit window'
          : '适应窗口'
        : isEn
          ? 'Actual size'
          : '原始尺寸';
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDialog();
    });
    for (const figure of document.querySelectorAll('figure.am-diagram')) {
      const svg = figure.querySelector('svg, img');
      if (!svg) continue;
      const actions = document.createElement('div');
      actions.className = 'diagram-actions';
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = isEn ? 'Enlarge' : '放大查看';
      button.addEventListener('click', () => {
        canvas.classList.remove('actual');
        const sizeBtn = document.getElementById('diagram-size');
        if (sizeBtn) sizeBtn.textContent = isEn ? 'Actual size' : '原始尺寸';
        canvas.replaceChildren(svg.cloneNode(true));
        const titleEl = document.getElementById('diagram-title');
        if (titleEl) {
          titleEl.textContent =
            svg.getAttribute('aria-label') ||
            svg.getAttribute('alt') ||
            (isEn ? 'Diagram' : '图示');
        }
        dialog.showModal();
      });
      actions.append(button);
      figure.prepend(actions);
    }
  }

  // ── 5. 离线轻量语法高亮（按语言区分关键字与注释写法）与代码一键复制 ──────
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const words = (list) => `\\b(${list.trim().split(/\s+/).join('|')})\\b`;
  const STR_DQ = `"(?:\\\\.|[^"\\\\\\n])*"`;
  const STR_SQ = `'(?:\\\\.|[^'\\\\\\n])*'`;
  const HASH_COMMENT = `(?:^|(?<=\\s))#[^\\n]*`;
  const LANG_RULES = {
    go: {
      comment: `\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/`,
      string: `\`[^\`]*\`|${STR_DQ}|${STR_SQ}`,
      keyword: `break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var`,
      constant: `nil true false iota any bool byte comparable complex64 complex128 error float32 float64 int int8 int16 int32 int64 rune string uint uint8 uint16 uint32 uint64 uintptr`,
    },
    python: {
      comment: `#[^\\n]*`,
      string: `[rbfuRBFU]{0,2}(?:"""[\\s\\S]*?"""|'\'\''[\\s\\S]*?'\'\''|${STR_DQ}|${STR_SQ})`,
      decorator: `@[A-Za-z_][\\w.]*`,
      keyword: `and as assert async await break class continue def del elif else except finally for from global if import in is lambda match case nonlocal not or pass raise return try while with yield`,
      constant: `None True False self cls int str float bool bytes dict list set tuple`,
    },
    ts: {
      comment: `\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/`,
      string: `\`(?:\\\\.|[^\`\\\\])*\`|${STR_DQ}|${STR_SQ}`,
      decorator: `@[A-Za-z_][\\w.]*`,
      keyword: `abstract as async await break case catch class const continue default delete do else enum export extends finally for from function if implements import in instanceof interface let new of private protected public readonly return satisfies static switch throw try type typeof var void while yield`,
      constant: `null undefined true false this string number boolean unknown never any void`,
    },
    shell: {
      comment: HASH_COMMENT,
      string: `${STR_DQ}|${STR_SQ}`,
      keyword: `if then else elif fi for in do done case esac while until function export local return sudo`,
      constant: `true false`,
    },
    yaml: {
      comment: HASH_COMMENT,
      string: `${STR_DQ}|${STR_SQ}`,
      constant: `true false null yes no on off`,
    },
  };
  const LANG_ALIAS = {
    golang: 'go', py: 'python', python3: 'python', typescript: 'ts', javascript: 'ts', js: 'ts', tsx: 'ts', jsx: 'ts',
    bash: 'shell', sh: 'shell', zsh: 'shell', console: 'shell', makefile: 'shell', make: 'shell', dockerfile: 'shell',
    toml: 'yaml', yml: 'yaml', ini: 'yaml',
  };
  const regexCache = {};
  const tokenRegex = (lang) => {
    if (regexCache[lang]) return regexCache[lang];
    const r = LANG_RULES[lang];
    const parts = [
      r.comment || '(?!)',
      r.string || '(?!)',
      r.decorator || '(?!)',
      r.keyword ? words(r.keyword) : '(?!)',
      r.constant ? words(r.constant) : '(?!)',
      `\\b([A-Z][A-Za-z0-9_]*)\\b`,
      `\\b([A-Za-z_]\\w*)(?=\\s*\\()`,
      `\\b(\\d+(?:\\.\\d+)?)\\b`,
    ].map((p, i) => (i < 3 ? `(${p})` : p));
    return (regexCache[lang] = new RegExp(parts.join('|'), 'gm'));
  };
  const CLASSES = ['tok-comment', 'tok-string', 'tok-decorator', 'tok-keyword', 'tok-const', 'tok-type', 'tok-func', 'tok-number'];

  const highlightCode = (raw, lang) => {
    if (!LANG_RULES[lang]) return esc(raw); // text 等未知语言：只转义，不上色
    const re = tokenRegex(lang);
    let out = '';
    let last = 0;
    re.lastIndex = 0;
    for (const m of raw.matchAll(re)) {
      if (!m[0]) continue;
      out += esc(raw.slice(last, m.index));
      const g = m.slice(1).findIndex((v) => v !== undefined);
      out += g >= 0 ? `<span class="${CLASSES[g]}">${esc(m[0])}</span>` : esc(m[0]);
      last = m.index + m[0].length;
    }
    return out + esc(raw.slice(last));
  };

  const codeLangOf = (code) => {
    const block = code.closest('.am-codeblock');
    const raw = (code.dataset.lang || block?.querySelector('.am-code-lang')?.textContent || '').trim().toLowerCase();
    return LANG_ALIAS[raw] || raw;
  };

  for (const code of document.querySelectorAll('pre code')) {
    const raw = code.textContent;
    code.innerHTML = highlightCode(raw, codeLangOf(code));
    const pre = code.closest('pre');
    const block = pre.closest('.am-codeblock') || pre.parentElement;
    const header = block.querySelector('.am-code-head');
    const button = document.createElement('button');
    button.className = 'code-copy';
    button.type = 'button';
    button.textContent = isEn ? 'Copy code' : '复制代码';
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(raw);
        button.textContent = isEn ? 'Copied' : '已复制';
        setTimeout(() => {
          button.textContent = isEn ? 'Copy code' : '复制代码';
        }, 1400);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = isEn ? 'Selected, press Ctrl+C' : '已选中，请复制';
      }
    });
    (header || block).append(button);
  }

  // ── 6. 阅读进度条 + 记住每篇读到的位置 ───────────────────────────────────
  if (!isShelfPage && document.querySelector('.chapter')) {
    const bar = document.createElement('div');
    bar.className = 'read-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);

    const posKey = `${POS_KEY_PREFIX}${getPathSegments(location.pathname).slice(-2).join('/')}`;
    let ticking = false;
    let saveTimer = null;
    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    // 位置按「所在小节 + 在小节内的比例」记录：侧栏收起、窗口变宽导致排版变化后仍能回到同一段
    const savePos = () => {
      const y = Math.round(window.scrollY);
      // 接近开头或已读到末尾就不再记，下次直接从头打开
      if (y < 400 || y > maxScroll() - 80) {
        writeStorage(posKey, null);
        return;
      }
      let anchor = null;
      for (const sec of lessonSections) {
        if (sec.el.getBoundingClientRect().top <= 1) anchor = sec;
        else break;
      }
      const rec = { y, t: Date.now() };
      if (anchor) {
        rec.id = anchor.id;
        const box = anchor.el.getBoundingClientRect();
        rec.r = Math.round((-box.top / Math.max(1, box.height)) * 10000) / 10000;
      }
      writeStorage(posKey, JSON.stringify(rec));
    };
    const onScrollProgress = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          bar.style.transform = `scaleX(${Math.min(1, window.scrollY / maxScroll())})`;
        });
      }
      clearTimeout(saveTimer);
      saveTimer = setTimeout(savePos, 400);
    };
    window.addEventListener('scroll', onScrollProgress, { passive: true });
    window.addEventListener('resize', onScrollProgress, { passive: true });
    window.addEventListener('pagehide', savePos);
    onScrollProgress();

    // 只在「新打开」时恢复；刷新、前进后退交给浏览器自己处理，带 #锚点 时尊重锚点
    const navType = performance.getEntriesByType?.('navigation')?.[0]?.type || 'navigate';
    const saved = readJSON(posKey);
    if (!location.hash && navType === 'navigate' && saved && saved.y > 400) {
      const restore = () => {
        const sec = saved.id && document.getElementById(saved.id);
        const box = sec?.getBoundingClientRect();
        const top = box ? box.top + window.scrollY + (saved.r || 0) * box.height : saved.y;
        window.scrollTo({ top: Math.min(top, maxScroll()), behavior: 'instant' });
        showToast(isEn ? 'Resumed where you left off' : '已回到上次读到的位置', {
          label: isEn ? 'Start over' : '从头开始',
          onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
        });
      };
      if (document.readyState === 'complete') restore();
      else window.addEventListener('load', restore, { once: true });
    }
  }

  // ── 7. 键盘：「/」聚焦目录搜索，Esc 清空 ─────────────────────────────────
  const navSearch = document.getElementById('chapter-search');
  if (navSearch) {
    if (canHover.matches) {
      navSearch.placeholder = isEn ? 'Search notes ( / )' : '查找笔记或目录（按 / 聚焦）';
    }
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      e.preventDefault();
      if (narrowLayout.matches) {
        if (menu) menu.open = true;
      } else if (document.documentElement.classList.contains('sidebar-collapsed')) {
        document.getElementById('sidebar-expand')?.click();
      }
      requestAnimationFrame(() => navSearch.focus());
    });
    navSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navSearch.value) {
        e.stopPropagation();
        navSearch.value = '';
        navSearch.dispatchEvent(new Event('input'));
      } else if (e.key === 'Escape') {
        navSearch.blur();
      }
    });
  }

  // ── 8. 「跳到正文」链接（键盘用户 Tab 第一下就能越过侧栏） ─────────────────
  const mainEl = document.querySelector('main.content');
  if (mainEl && !document.querySelector('.skip-link')) {
    if (!mainEl.id) mainEl.id = 'main-content';
    mainEl.tabIndex = -1;
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = `#${mainEl.id}`;
    skip.textContent = isEn ? 'Skip to content' : '跳到正文';
    document.body.prepend(skip);
  }
})();
