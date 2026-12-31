// Tech Rescue — Main Application Controller
(() => {
  let config = null;
  let categories = [];
  let fileIndex = new Map();
  let activeFileId = null;

  const ICONS = {
    'battery-charging': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.19M15 6h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3.19"/><line x1="23" y1="13" x2="23" y2="11"/><polyline points="11 6 7 12 13 12 9 18"/></svg>',
    'cpu': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
    'power': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
    'sun': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    'monitor': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    'radio': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg>',
    'activity': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    'folder': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>'
  };

  function getIcon(name) {
    return ICONS[name] || ICONS['folder'];
  }

  function getCatColor(cat) {
    return TRStorage.getCategoryColor(cat.id, cat.color || '#06b6d4');
  }

  function getAllFlatFiles() {
    const list = [];
    categories.forEach(cat => {
      const color = getCatColor(cat);
      (cat.files || []).forEach(file => {
        list.push({
          ...file,
          categoryId: cat.id,
          categoryTitle: cat.title,
          categoryColor: color,
          categoryIcon: cat.icon
        });
      });
    });
    return list;
  }

  function buildIndex() {
    fileIndex.clear();
    categories.forEach(cat => {
      (cat.files || []).forEach(file => {
        fileIndex.set(file.id, { file, cat });
      });
    });
  }


  let activeWorkspaceView = null;

  async function openWorkspaceView(viewName) {
    activeFileId = null;
    activeWorkspaceView = viewName;
    activeWorkspaceView = null; document.getElementById('workspaceView')?.classList.remove('active'); document.getElementById('homeView').style.display = 'none';
    document.getElementById('viewerWrap').classList.remove('active');
    const ws = document.getElementById('workspaceView');
    ws.classList.add('active');
    document.querySelectorAll('.sidebar .nav-item').forEach(el => el.classList.remove('active'));
    document.querySelector(`.sidebar .nav-item[data-view="${viewName}"]`)?.classList.add('active');

    const titles = {
      'profile': 'User Profile',
      'shortcuts': 'Keyboard Shortcuts',
      'dashboard-editor': 'Dashboard Editor',
      'branding': 'App Branding',
      'files': 'File Manager',
      'folders': 'Folder Manager',
      'recycle': 'Recycle Bin',
      'notepad': 'Personal Notepad',
      'backup': 'Backup & Restore',
      'storage': 'Storage Manager',
      'activity': 'Recent Activity',
      'quick-access': 'Quick Access'
    };
    document.getElementById('pageTitle').textContent = titles[viewName] || 'Workspace';
    document.getElementById('breadcrumb').innerHTML = `<span>Tech Rescue</span> / <span>${titles[viewName] || viewName}</span>`;

    if (viewName === 'profile') await TRProfile.renderView(ws);
    else if (viewName === 'shortcuts') await TRShortcuts.renderView(ws);
    else if (viewName === 'dashboard-editor') await TRDashboardEditor.renderView(ws);
    else if (viewName === 'branding') await TRBranding.renderView(ws);
    else if (viewName === 'files') await TRFileManager.renderView(ws);
    else if (viewName === 'folders') await TRFolderManager.renderView(ws);
    else if (viewName === 'recycle') await TRRecycleBin.renderView(ws);
    else if (viewName === 'notepad') await TRNotepad.renderView(ws);
    else if (viewName === 'backup') await TRBackupRestore.renderView(ws);
    else if (viewName === 'storage') await TRStorageManager.renderView(ws);
    else if (viewName === 'activity') await TRActivity.renderView(ws);
    else if (viewName === 'quick-access') {
      const dc = await TRDashboardEditor.load();
      const ids = dc.quickAccessIds || [];
      ws.innerHTML = `
        <div class="page-head"><div><h1>Quick Access</h1><p class="page-sub">Pinned lessons &amp; custom cards.</p></div></div>
        <div class="mini-list-grid">
          ${ids.length ? ids.map(id => {
            const entry = fileIndex.get(id);
            if (!entry) return '';
            return `<button type="button" class="mini-card" data-open-id="${id}" style="--cat-color:${getCatColor(entry.cat)}">
              <span class="mini-card-cat">${entry.cat.title}</span>
              <span class="mini-card-title">${entry.file.title}</span>
            </button>`;
          }).join('') : `<div class="empty-note">No pinned items yet.</div>`}
        </div>
      `;
      ws.querySelectorAll('[data-open-id]').forEach(b => b.onclick = () => openLesson(b.dataset.openId));
    }
  }

  function renderSidebar() {
    const nav = document.getElementById('categoryNav');
    if (!nav) return;
    const expanded = new Set(TRStorage.get('expandedCategories', categories.map(c => c.id)));
    const activeEntry = activeFileId ? fileIndex.get(activeFileId) : null;

    nav.innerHTML = categories.map(cat => {
      const color = getCatColor(cat);
      const isExpanded = expanded.has(cat.id);
      const hasActive = activeEntry && activeEntry.cat.id === cat.id;
      const filesHtml = (cat.files || []).map(f => `
        <button type="button" class="file-item ${f.id === activeFileId ? 'active' : ''}" data-file-id="${f.id}" title="${f.title}">
          <span class="file-dot"></span>
          <span class="nav-label">${f.title}</span>
        </button>
      `).join('');

      return `
        <div class="cat-group ${isExpanded ? 'expanded' : ''} ${hasActive ? 'has-active' : ''}" data-cat-id="${cat.id}" style="--cat-color:${color}">
          <button type="button" class="cat-header" data-toggle-cat="${cat.id}" title="${cat.title} (${(cat.files || []).length})">
            <span class="cat-icon">${getIcon(cat.icon)}</span>
            <span class="nav-label">${cat.title}</span>
            <span class="nav-badge">${(cat.files || []).length}</span>
            <svg class="cat-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <div class="cat-files">${filesHtml}</div>
        </div>
      `;
    }).join('');

    nav.querySelectorAll('[data-toggle-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleCat;
        const group = btn.closest('.cat-group');
        const sidebar = document.getElementById('sidebar');
        if (sidebar && sidebar.classList.contains('collapsed')) {
          setSidebarCollapsed(false);
          group.classList.add('expanded');
          saveExpanded();
          return;
        }
        group.classList.toggle('expanded');
        saveExpanded();
      });
    });

    nav.querySelectorAll('[data-file-id]').forEach(btn => {
      btn.addEventListener('click', () => openLesson(btn.dataset.fileId));
    });

    updateSidebarCounts();
  }

  function saveExpanded() {
    const ids = [];
    document.querySelectorAll('.cat-group.expanded').forEach(el => ids.push(el.dataset.catId));
    TRStorage.set('expandedCategories', ids);
  }

  function updateSidebarCounts() {
    const favCount = document.getElementById('favCountBadge');
    const recCount = document.getElementById('recentCountBadge');
    if (favCount) favCount.textContent = TRStorage.get('favorites', []).length;
    if (recCount) recCount.textContent = TRStorage.get('recent', []).length;
  }

  async function renderHome() {
    const home = document.getElementById('homeView');
    if (!home) return;
    const dc = await TRDashboardEditor.load();
    const branding = await TRBranding.load();

    const totalFiles = fileIndex.size;
    const favIds = TRStorage.get('favorites', []);
    const recentIds = TRStorage.get('recent', []);

    const favHtml = favIds.length
      ? `<div class="mini-list-grid">${favIds.map(id => {
          const entry = fileIndex.get(id);
          if (!entry) return '';
          return `<button type="button" class="mini-card" data-open-id="${id}" style="--cat-color:${getCatColor(entry.cat)}">
            <span class="mini-card-cat">${entry.cat.title}</span>
            <span class="mini-card-title">${entry.file.title}</span>
          </button>`;
        }).join('')}</div>`
      : `<div class="empty-note">No favorites yet. Open any lesson and click the star icon in the toolbar to bookmark it.</div>`;

    const recentHtml = recentIds.length
      ? `<div class="mini-list-grid">${recentIds.slice(0, 6).map(id => {
          const entry = fileIndex.get(id);
          if (!entry) return '';
          return `<button type="button" class="mini-card" data-open-id="${id}" style="--cat-color:${getCatColor(entry.cat)}">
            <span class="mini-card-cat">${entry.cat.title}</span>
            <span class="mini-card-title">${entry.file.title}</span>
          </button>`;
        }).join('')}</div>`
      : `<div class="empty-note">Your recently opened smartboards will appear here automatically.</div>`;

    const catCardsHtml = categories.map(cat => {
      const color = getCatColor(cat);
      const links = (cat.files || []).map(f => `
        <button type="button" class="cat-card-link" data-open-id="${f.id}">
          <span class="cat-card-link-dot"></span>
          <span>${f.title}</span>
        </button>
      `).join('');
      return `
        <div class="cat-card" style="--cat-color:${color}">
          <div class="cat-card-top">
            <div class="cat-card-icon">${getIcon(cat.icon)}</div>
            <div>
              <div class="cat-card-title">${cat.title}</div>
              <div class="cat-card-count">${(cat.files || []).length} interactive lesson${(cat.files || []).length === 1 ? '' : 's'}</div>
            </div>
          </div>
          <div class="cat-card-desc">${cat.description || ''}</div>
          <div class="cat-card-files">${links}</div>
        </div>
      `;
    }).join('');

    home.innerHTML = `
      <div class="home-hero">
        <div>
          ${dc.showHero ? `<div class="hero-badge">${dc.heroBadge || branding.appName}</div><h1 class="hero-title">${dc.heroTitle || branding.welcomeHeading}</h1><p class="hero-desc">${dc.heroDescription || branding.description}</p>` : ``}
        </div>
        <div class="hero-stats">
          <div class="stat-card">
            <div class="stat-value">${categories.length}</div>
            <div class="stat-label">Categories</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${totalFiles}</div>
            <div class="stat-label">Lessons</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">5</div>
            <div class="stat-label">Themes</div>
          </div>
        </div>
      </div>

      <div class="section-heading">
        <h2>Training Categories</h2>
        <span>Click any lesson to launch inside the Smartboard viewer</span>
      </div>
      <div class="category-grid">${catCardsHtml}</div>

      <div class="section-heading" id="favoritesSection">
        <h2>Favorites</h2>
        <span>${favIds.length} bookmarked</span>
      </div>
      ${favHtml}

      <div class="section-heading" id="recentSection">
        <h2>Recently Opened</h2>
        <span>Quick resume</span>
      </div>
      ${recentHtml}
    `;

    home.querySelectorAll('[data-open-id]').forEach(btn => {
      btn.addEventListener('click', () => openLesson(btn.dataset.openId));
    });
  }

  function showHome(pushHistory = true) {
    activeFileId = null;
    TRStorage.set('lastLessonId', null);
    activeWorkspaceView = null; document.getElementById('workspaceView')?.classList.remove('active'); document.getElementById('homeView').style.display = 'block';
    document.getElementById('viewerWrap').classList.remove('active');
    document.getElementById('pageTitle').textContent = 'Dashboard Home';
    document.getElementById('breadcrumb').innerHTML = '<span>Tech Rescue</span> / <span>Overview</span>';
    document.getElementById('favBtn').disabled = true;
    document.getElementById('favBtn').classList.remove('active');
    document.getElementById('reloadBtn').disabled = true;
    document.getElementById('navHome').classList.add('active');
    if (pushHistory) {
      TRNavigation.push('home');
      history.replaceState(null, '', '#home');
    }
    renderHome();
    renderSidebar();
  }

  function openLesson(fileId, pushHistory = true) {
    const entry = fileIndex.get(fileId);
    if (!entry) return;
    const { file, cat } = entry;
    const color = getCatColor(cat);

    activeFileId = fileId;
    TRStorage.set('lastLessonId', fileId);
    TRStorage.pushRecent(fileId);

    document.getElementById('homeView').style.display = 'none';
    document.getElementById('viewerWrap').classList.add('active');
    document.getElementById('viewerError').classList.remove('show');
    document.getElementById('viewerLoader').classList.add('show');

    document.getElementById('pageTitle').textContent = file.title;
    document.getElementById('breadcrumb').innerHTML = `
      <span>Tech Rescue</span> /
      <span class="breadcrumb-cat-dot" style="background:${color}"></span>
      <span>${cat.title}</span> /
      <span>${file.title}</span>
    `;

    const favBtn = document.getElementById('favBtn');
    favBtn.disabled = false;
    favBtn.classList.toggle('active', TRStorage.isFavorite(fileId));
    document.getElementById('reloadBtn').disabled = false;
    document.getElementById('navHome').classList.remove('active');

    const iframe = document.getElementById('contentIframe');
    const encodedPath = file.path.split('/').map(encodeURIComponent).join('/');
    iframe.onload = () => {
      document.getElementById('viewerLoader').classList.remove('show');
    };
    iframe.onerror = () => {
      document.getElementById('viewerLoader').classList.remove('show');
      document.getElementById('viewerError').classList.add('show');
      document.getElementById('errorFilePath').textContent = file.path;
    };
    iframe.src = encodedPath;

    // Ensure category is expanded
    const exp = new Set(TRStorage.get('expandedCategories', []));
    exp.add(cat.id);
    TRStorage.set('expandedCategories', Array.from(exp));

    if (pushHistory) {
      TRNavigation.push(fileId);
      history.replaceState(null, '', '#lesson=' + encodeURIComponent(fileId));
    }
    renderSidebar();
  }

  function reloadCurrent() {
    if (!activeFileId) return;
    const iframe = document.getElementById('contentIframe');
    document.getElementById('viewerLoader').classList.add('show');
    iframe.src = iframe.src;
  }

  function setSidebarCollapsed(collapsed) {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    sidebar.classList.toggle('collapsed', collapsed);
    TRStorage.set('sidebarCollapsed', collapsed);
  }

  function renderCategoryColorSettings() {
    const list = document.getElementById('catColorList');
    if (!list) return;
    list.innerHTML = categories.map(cat => `
      <div class="cat-color-row">
        <div class="cat-color-info">
          <span class="cat-icon" style="--cat-color:${getCatColor(cat)}">${getIcon(cat.icon)}</span>
          <span>${cat.title}</span>
        </div>
        <input type="color" class="cat-color-input" data-cat-color="${cat.id}" value="${getCatColor(cat)}" title="Customize ${cat.title} color">
      </div>
    `).join('');

    list.querySelectorAll('[data-cat-color]').forEach(input => {
      input.addEventListener('input', (e) => {
        TRStorage.setCategoryColor(input.dataset.catColor, e.target.value);
        renderSidebar();
        if (!activeFileId) renderHome();
        else {
          const entry = fileIndex.get(activeFileId);
          if (entry && entry.cat.id === input.dataset.catColor) {
            const dot = document.querySelector('.breadcrumb-cat-dot');
            if (dot) dot.style.background = e.target.value;
          }
        }
      });
    });
  }

  function openSettings() {
    TRThemes.renderSelector(document.getElementById('themeGrid'));
    renderCategoryColorSettings();
    document.getElementById('settingsModal').classList.add('open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function bindEvents() {
    document.getElementById('brandHome').addEventListener('click', () => showHome());
    document.getElementById('navHome').addEventListener('click', () => showHome());
    document.getElementById('homeBtn').addEventListener('click', () => showHome());

    document.getElementById('navFavorites').addEventListener('click', () => {
      showHome();
      setTimeout(() => document.getElementById('favoritesSection')?.scrollIntoView({ behavior: 'smooth' }), 60);
    });
    document.getElementById('navRecent').addEventListener('click', () => {
      showHome();
      setTimeout(() => document.getElementById('recentSection')?.scrollIntoView({ behavior: 'smooth' }), 60);
    });

    document.getElementById('collapseBtn').addEventListener('click', () => setSidebarCollapsed(true));
    document.getElementById('expandFloatBtn').addEventListener('click', () => setSidebarCollapsed(false));

    document.getElementById('backBtn').addEventListener('click', () => {
      TRNavigation.back(key => key === 'home' ? showHome(false) : openLesson(key, false));
    });
    document.getElementById('forwardBtn').addEventListener('click', () => {
      TRNavigation.forward(key => key === 'home' ? showHome(false) : openLesson(key, false));
    });
    document.getElementById('reloadBtn').addEventListener('click', reloadCurrent);
    document.getElementById('favBtn').addEventListener('click', () => {
      if (!activeFileId) return;
      const isFav = TRStorage.toggleFavorite(activeFileId);
      document.getElementById('favBtn').classList.toggle('active', isFav);
      updateSidebarCounts();
    });

    document.getElementById('searchOpenBtn').addEventListener('click', () => TRSearch.open());
    document.querySelectorAll('.sidebar .nav-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => openWorkspaceView(btn.dataset.view));
    });
    document.getElementById('navSettings').addEventListener('click', openSettings);
    document.getElementById('settingsBtn').addEventListener('click', openSettings);
    document.getElementById('closeSettingsBtn').addEventListener('click', () => closeModal('settingsModal'));
    document.getElementById('settingsModal').addEventListener('click', (e) => {
      if (e.target.id === 'settingsModal') closeModal('settingsModal');
    });

    document.getElementById('resetColorsBtn').addEventListener('click', () => {
      TRStorage.resetCategoryColors();
      renderCategoryColorSettings();
      renderSidebar();
      if (!activeFileId) renderHome();
    });

    document.getElementById('shortcutsBtn').addEventListener('click', () => {
      document.getElementById('shortcutsModal').classList.add('open');
    });
    document.getElementById('closeShortcutsBtn').addEventListener('click', () => closeModal('shortcutsModal'));
    document.getElementById('shortcutsModal').addEventListener('click', (e) => {
      if (e.target.id === 'shortcutsModal') closeModal('shortcutsModal');
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (TRPresentation.isPresenting()) TRPresentation.exit();
        closeModal('searchModal');
        closeModal('settingsModal');
        closeModal('shortcutsModal');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        TRSearch.open();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        showHome();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        const sidebar = document.getElementById('sidebar');
        setSidebarCollapsed(!sidebar.classList.contains('collapsed'));
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        TRNavigation.back(key => key === 'home' ? showHome(false) : openLesson(key, false));
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        TRNavigation.forward(key => key === 'home' ? showHome(false) : openLesson(key, false));
      }
    });
  }

  async function init() {
    TRThemes.init();
    TRBranding.load().then(b => TRBranding.applyToDOM(b)).catch(() => {});
    TRShortcuts.load().catch(() => {});

    TRPresentation.init();
    setSidebarCollapsed(TRStorage.get('sidebarCollapsed', false));
    bindEvents();

    try {
      const res = await fetch('materials.json');
      if (!res.ok) throw new Error('Failed to load materials.json');
      config = await res.json();
      categories = config.categories || [];
      buildIndex();
      TRSearch.init(getAllFlatFiles, (id) => openLesson(id));

      // Restore from URL hash or LocalStorage
      const hash = window.location.hash || '';
      if (hash.startsWith('#lesson=')) {
        const id = decodeURIComponent(hash.slice('#lesson='.length));
        if (fileIndex.has(id)) {
          openLesson(id);
          return;
        }
      }
      const lastId = TRStorage.get('lastLessonId', null);
      if (lastId && fileIndex.has(lastId)) {
        openLesson(lastId);
      } else {
        showHome();
      }
    } catch (err) {
      document.getElementById('homeView').innerHTML = `
        <div class="empty-note" style="max-width:560px;margin:40px auto">
          <strong>Configuration Error:</strong> Could not load <code>materials.json</code>.
          If opening locally via <code>file://</code>, please run a local server (e.g. VS Code Live Server or <code>python -m http.server</code>) or deploy to GitHub Pages.
        </div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
