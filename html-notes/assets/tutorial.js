(() => {
  const isEn = document.documentElement.lang.toLowerCase().startsWith('en');
  const narrowLayout = matchMedia('(max-width:1000px)');
  const canHover = matchMedia('(hover:hover) and (pointer:fine)');

  const fileNameOf = (pathLike) => {
    const clean = (pathLike || '').split('#')[0].split('?')[0];
    try {
      return decodeURIComponent(clean.split('/').pop() || '');
    } catch {
      return clean.split('/').pop() || '';
    }
  };

  // ── 1. 首页书架卡片与左侧专题链接自动同步最新统计与入口 ──────────────────
  const collections = window.NOTE_COLLECTIONS || {};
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
      el.setAttribute('href', `${id}/${first.file}`);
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
    if (startLink) startLink.setAttribute('href', `${id}/${first.file}`);

    const titleLink = el.querySelector('[data-collection-title-link]');
    if (titleLink) titleLink.setAttribute('href', `${id}/${first.file}`);

    const latestLink = el.querySelector('[data-collection-latest-link]');
    if (latestLink) {
      latestLink.setAttribute('href', `${id}/${last.file}`);
      latestLink.textContent = last.title;
    }

    const continueBtn = el.querySelector('[data-collection-continue]');
    if (continueBtn) {
      if (items.length > 1) {
        continueBtn.setAttribute('href', `${id}/${last.file}`);
        continueBtn.hidden = false;
      } else {
        continueBtn.hidden = true;
      }
    }
  }

  // ── 2. 专题内左侧跨章节目录 + 底部上一章/下一章（读取 window.NOTE_NAV） ──
  const navConfig = window.NOTE_NAV;
  const sidebarNav = document.getElementById('sidebar-nav');
  const currentFile = fileNameOf(location.pathname);

  if (navConfig && sidebarNav && !document.body.classList.contains('shelf-page')) {
    const brand = document.querySelector('.sidebar .brand');
    if (brand) {
      if (navConfig.homeHref) brand.setAttribute('href', navConfig.homeHref);
      brand.replaceChildren(
        document.createTextNode(navConfig.title || 'Study Notes'),
        (() => {
          const small = document.createElement('small');
          small.textContent = navConfig.subtitle || '';
          return small;
        })()
      );
    }

    const searchInput = document.getElementById('chapter-search');
    if (searchInput && navConfig.searchPlaceholder) {
      searchInput.placeholder = navConfig.searchPlaceholder;
    }

    const frag = document.createDocumentFragment();
    if (navConfig.homeHref) {
      const home = document.createElement('a');
      home.className = 'chapter-link chapter-home';
      home.href = navConfig.homeHref;
      home.textContent = navConfig.homeLabel || (isEn ? '← Back to Notes' : '← 返回笔记总书架');
      frag.append(home);
    }

    const flatItems = [];
    for (const group of navConfig.groups || []) {
      const groupId = `g-${flatItems.length}`;
      if (group.title) {
        const heading = document.createElement('div');
        heading.className = 'nav-group-title';
        heading.dataset.navGroup = groupId;
        heading.textContent = group.title;
        frag.append(heading);
      }
      for (const item of group.items || []) {
        flatItems.push(item);
        const link = document.createElement('a');
        link.className = 'chapter-link';
        link.href = item.file;
        link.dataset.navFile = item.file;
        link.dataset.navGroup = groupId;
        link.textContent = item.title;
        if (fileNameOf(item.file) === currentFile) {
          link.classList.add('active');
          link.setAttribute('aria-current', 'page');
        }
        frag.append(link);
      }
    }

    sidebarNav.replaceChildren(frag);

    // 底部上一章 / 回到顶部 / 下一章
    const chapterNavEl = document.getElementById('chapter-nav') || document.querySelector('nav.chapter-nav');
    if (chapterNavEl && flatItems.length) {
      const idx = flatItems.findIndex((it) => fileNameOf(it.file) === currentFile);
      const navFrag = document.createDocumentFragment();

      const prevLink = document.createElement('a');
      if (idx > 0) {
        const prev = flatItems[idx - 1];
        prevLink.href = prev.file;
        prevLink.textContent = `← ${navConfig.unitLabel === '章' ? '上一章' : '上一篇'}：${prev.title}`;
      } else {
        prevLink.href = navConfig.homeHref || '../index.html';
        prevLink.textContent = navConfig.homeLabel || '← 返回笔记总书架';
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
        nextLink.href = next.file;
        nextLink.textContent = `${navConfig.unitLabel === '章' ? '下一章' : '下一篇'}：${next.title} →`;
        navFrag.append(nextLink);
      } else if (navConfig.upcoming) {
        const upcoming = document.createElement('span');
        upcoming.className = 'chapter-nav-muted';
        upcoming.textContent = `待更新：${navConfig.upcoming}`;
        navFrag.append(upcoming);
      }

      chapterNavEl.replaceChildren(navFrag);
    }
  }

  // ── 3. 左侧目录响应式折叠与搜索过滤 ───────────────────────────────────────
  const menu = document.getElementById('chapter-menu');
  const syncMenu = () => {
    if (menu) menu.open = !narrowLayout.matches;
  };
  narrowLayout.addEventListener('change', syncMenu);
  syncMenu();

  const navLinks = [
    ...document.querySelectorAll(
      '.sidebar .chapter-link[data-nav-file], .sidebar .chapter-link[data-shelf-item], .sidebar .chapter-link[data-chapter]'
    ),
  ];
  const groupTitles = [...document.querySelectorAll('.sidebar .nav-group-title[data-nav-group]')];
  const search = document.getElementById('chapter-search');
  const count = document.getElementById('search-count');

  if (search && count && navLinks.length) {
    const corpus = navLinks.map((a) => ({
      el: a,
      text: a.textContent.toLowerCase(),
      group: a.dataset.navGroup || '',
    }));
    search.addEventListener('input', () => {
      const term = search.value.trim().toLowerCase();
      let found = 0;
      const visibleGroups = new Set();
      for (const item of corpus) {
        const match = !term || item.text.includes(term);
        item.el.hidden = !match;
        if (match) {
          found++;
          if (item.group) visibleGroups.add(item.group);
        }
      }
      for (const gt of groupTitles) {
        gt.hidden = Boolean(term && !visibleGroups.has(gt.dataset.navGroup));
      }
      count.textContent = term
        ? isEn
          ? `${found} matching items`
          : `${found} 个匹配项`
        : '';
    });
  }

  for (const a of navLinks) {
    a.addEventListener('click', () => {
      if (narrowLayout.matches && menu) menu.open = false;
    });
  }

  // ── 4. 右侧 Hover 悬浮页内大纲（自动提取 section.lesson-section > h3） ────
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

  // ── 5. 架构图弹窗放大查看 ──────────────────────────────────────────────────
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

  // ── 6. 离线轻量语法高亮与代码一键复制 ──────────────────────────────────────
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
