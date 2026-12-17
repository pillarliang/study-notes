(() => {
  const isEn = document.documentElement.lang.toLowerCase().startsWith('en');
  const narrowLayout = matchMedia('(max-width:1000px)');
  const canHover = matchMedia('(hover:hover) and (pointer:fine)');

  const FOLDER_ORDER = ['go', 'infra', 'work', 'reading'];
  const SIDEBAR_STORAGE_KEY = 'study-notes:sidebar-collapsed';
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
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage failures under restricted file:// or private browsing contexts.
    }
  };

  const fileNameOf = (pathLike) => {
    const clean = (pathLike || '').split('#')[0].split('?')[0];
    try {
      return decodeURIComponent(clean.split('/').pop() || '');
    } catch {
      return clean.split('/').pop() || '';
    }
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
  const isShelfPage = document.body.classList.contains('shelf-page');
  const homeHref = isShelfPage ? '#overview' : `${rootPrefix}index.html`;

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
    const currentFile = segments[segments.length - 1] || '';
    const parentDir = segments[segments.length - 2] || '';

    let activeFolderId = '';
    if (!isShelfPage) {
      if (parentDir && collections[parentDir]) {
        activeFolderId = parentDir;
      } else if (initialNavId && collections[initialNavId]) {
        activeFolderId = initialNavId;
      } else {
        for (const id of orderedIds) {
          const items = (collections[id].groups || []).flatMap((g) => g.items || []);
          if (items.some((it) => fileNameOf(it.file) === currentFile)) {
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
        for (const item of items) {
          const link = document.createElement('a');
          link.className = 'chapter-link nav-folder-item';
          link.href = `${rootPrefix}${folderId}/${item.file}`;
          link.dataset.navFile = item.file;
          link.textContent = item.title;
          if (hasActive && fileNameOf(item.file) === currentFile) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
          }
          link.addEventListener('click', () => {
            if (narrowLayout.matches && menu) menu.open = false;
          });
          itemsBox.append(link);
          itemEntries.push({
            el: link,
            text: `${item.title} ${item.file}`.toLowerCase(),
          });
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
        const idx = flatItems.findIndex((it) => fileNameOf(it.file) === currentFile);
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

  // ── 4. 架构图弹窗放大查看 ──────────────────────────────────────────────────
  const dialog = document.getElementById('diagram-view');
  const canvas = document.getElementById('diagram-canvas');
  if (dialog && canvas) {
    const closeDialog = () => {
      dialog.close();
      canvas.replaceChildren();
    };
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

  // ── 5. 离线轻量语法高亮与代码一键复制 ──────────────────────────────────────
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const TOKEN_RE =
    /(\/\/[^\n]*|#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@[A-Za-z_][\w.]*)|\b(func|var|const|type|struct|interface|package|import|from|class|def|async|await|return|if|else|elif|for|in|range|with|as|try|except|raise|pass|defer|go|select|case|default|lambda|not|and|or|is)\b|\b(None|True|False|nil|true|false|self|error|string|int|bool|dict|list|bytes|float|HTTP)\b|\b([A-Z][A-Za-z0-9_]*)\b(?=\s*[\({.:,\]]|\s|$)|\b([A-Za-z_]\w*)(?=\s*\()|\b(\d+(?:\.\d+)?)\b/g;

  const highlightCode = (raw) => {
    let out = '';
    let last = 0;
    TOKEN_RE.lastIndex = 0;
    for (const m of raw.matchAll(TOKEN_RE)) {
      out += esc(raw.slice(last, m.index));
      const [full, cmt, str, dec, kw, lit, typ, fn, num] = m;
      if (cmt) out += `<span class="tok-comment">${esc(cmt)}</span>`;
      else if (str) out += `<span class="tok-string">${esc(str)}</span>`;
      else if (dec) out += `<span class="tok-decorator">${esc(dec)}</span>`;
      else if (kw) out += `<span class="tok-keyword">${esc(kw)}</span>`;
      else if (lit) out += `<span class="tok-const">${esc(lit)}</span>`;
      else if (typ) out += `<span class="tok-type">${esc(typ)}</span>`;
      else if (fn) out += `<span class="tok-func">${esc(fn)}</span>`;
      else if (num) out += `<span class="tok-number">${esc(num)}</span>`;
      else out += esc(full);
      last = m.index + full.length;
    }
    return out + esc(raw.slice(last));
  };

  for (const code of document.querySelectorAll('pre code')) {
    const raw = code.textContent;
    code.innerHTML = highlightCode(raw);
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
})();
