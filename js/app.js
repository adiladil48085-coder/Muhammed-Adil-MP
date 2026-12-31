// Tech Rescue — Main Application Controller (v2)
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

  function getIcon(name) { return ICONS[name] || ICONS['folder']; }
  function getCatColor(cat) { return TRStorage.getCategoryColor(cat.id, cat.color || '#06b6d4'); }

  function getInitials(name) {
    const parts = String(name || 'TR').trim().split(/\s+/);
    return parts.slice(0, 2).map(p => p[0] || '').join('').toUpperCase() || 'TR';
  }

  function compressImage(file, maxDim = 1024, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function applyBrandingAndProfileUI() {
    const branding = TRStorage.get('branding');
    const profile = TRStorage.get('profile');

    const logoEl = document.getElementById('sidebarBrandLogo');
    if (logoEl) {
      logoEl.innerHTML = branding.logoDataUrl
        ? `<img src="${branding.logoDataUrl}" alt="App Logo" />`
        : getInitials(branding.appName);
    }
    const nameEl = document.getElementById('sidebarBrandName');
    const subEl = document.getElementById('sidebarBrandSub');
    if (nameEl) nameEl.textContent = branding.appName || 'TECH RESCUE';
    if (subEl) subEl.textContent = branding.subtitle || 'Desktop Teaching Dashboard';
    document.title = `${branding.appName || 'TECH RESCUE'} — ${branding.subtitle || 'Desktop Teaching Dashboard'}`;

    const avEl = document.getElementById('sidebarAvatar');
    if (avEl) {
      avEl.innerHTML = profile.avatar
        ? `<img src="${profile.avatar}" alt="Profile DP" />`
        : getInitials(profile.name);
    }
    const pnEl = document.getElementById('sidebarProfileName');
    const prEl = document.getElementById('sidebarProfileRole');
    if (pnEl) pnEl.textContent = profile.name || 'Instructor';
    if (prEl) prEl.textContent = profile.phone ? `${profile.phone}` : (profile.role || 'Profile');

    const prevAv = document.getElementById('profileAvatarPreview');
    if (prevAv) {
      prevAv.innerHTML = profile.avatar ? `<img src="${profile.avatar}" alt="DP" />` : getInitials(profile.name);
    }
    const prevLogo = document.getElementById('brandLogoPreview');
    if (prevLogo) {
      prevLogo.innerHTML = branding.logoDataUrl ? `<img src="${branding.logoDataUrl}" alt="Logo" />` : getInitials(branding.appName);
    }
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

  function renderHome() {
    const home = document.getElementById('homeView');
    if (!home) return;
    const totalFiles = fileIndex.size;
    const favIds = TRStorage.get('favorites', []);
    const recentIds = TRStorage.get('recent', []);
    const dash = TRStorage.get('dashboard');
    const photos = TRStorage.get('photos', []);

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

    const photosHtml = photos.length
      ? `<div class="photo-gallery-grid">${photos.map(p => `
          <div class="photo-tile">
            <img src="${p.dataUrl}" alt="${p.name}" />
            <div class="photo-tile-foot">
              <span title="${p.name}">${p.name}</span>
              <button type="button" class="icon-btn" style="width:24px;height:24px" data-del-photo="${p.id}" title="Delete">&times;</button>
            </div>
          </div>
        `).join('')}</div>`
      : `<div class="empty-note">No uploaded desktop photos yet. Open Web App Settings &rarr; Photo Upload to add compressed photos.</div>`;

    home.innerHTML = `
      <div class="home-hero">
        <div>
          <div class="hero-badge">${dash.badge}</div>
          <h1 class="hero-title">${dash.title}</h1>
          <p class="hero-desc">${dash.description}</p>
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

      <div class="section-heading" id="photosSection">
        <h2>Uploaded Reference Photos</h2>
        <span>${photos.length} saved</span>
      </div>
      ${photosHtml}
    `;

    home.querySelectorAll('[data-open-id]').forEach(btn => {
      btn.addEventListener('click', () => openLesson(btn.dataset.openId));
    });
    home.querySelectorAll('[data-del-photo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const updated = TRStorage.get('photos', []).filter(p => p.id !== btn.dataset.delPhoto);
        TRStorage.set('photos', updated);
        renderHome();
      });
    });
  }

  function showHome(pushHistory = true) {
    activeFileId = null;
    TRStorage.set('lastLessonId', null);
    document.getElementById('homeView').style.display = 'block';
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
    iframe.onload = () => document.getElementById('viewerLoader').classList.remove('show');
    iframe.onerror = () => {
      document.getElementById('viewerLoader').classList.remove('show');
      document.getElementById('viewerError').classList.add('show');
      document.getElementById('errorFilePath').textContent = file.path;
    };
    iframe.src = encodedPath;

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
        <input type="color" class="cat-color-input" data-cat-color="${cat.id}" value="${getCatColor(cat)}">
      </div>
    `).join('');

    list.querySelectorAll('[data-cat-color]').forEach(input => {
      input.addEventListener('input', (e) => {
        TRStorage.setCategoryColor(input.dataset.catColor, e.target.value);
        renderSidebar();
        if (!activeFileId) renderHome();
      });
    });
  }

  function populateProfileForm() {
    const p = TRStorage.get('profile');
    document.getElementById('profName').value = p.name || '';
    document.getElementById('profPhone').value = p.phone || '';
    document.getElementById('profRole').value = p.role || '';
    document.getElementById('profEmail').value = p.email || '';
    document.getElementById('profBio').value = p.bio || '';
    applyBrandingAndProfileUI();
  }

  function populateDashboardForm() {
    const d = TRStorage.get('dashboard');
    document.getElementById('dashBadge').value = d.badge || '';
    document.getElementById('dashTitle').value = d.title || '';
    document.getElementById('dashDesc').value = d.description || '';
  }

  function populateBrandingForm() {
    const b = TRStorage.get('branding');
    document.getElementById('brandNameInput').value = b.appName || '';
    document.getElementById('brandSubInput').value = b.subtitle || '';
    applyBrandingAndProfileUI();
  }

  function renderShortcutsEditor() {
    const list = document.getElementById('shortcutEditorList');
    if (!list) return;
    const scs = TRStorage.get('shortcuts', TRStorage.DEFAULTS.shortcuts);
    list.innerHTML = scs.map((s, idx) => `
      <div class="shortcut-row" data-sc-idx="${idx}">
        <input type="text" class="form-input sc-label" value="${s.label}" />
        <select class="form-select sc-action">
          ${['search','home','toggleSidebar','back','forward','toggleTvMode','openSettings'].map(a =>
            `<option value="${a}" ${s.action === a ? 'selected' : ''}>${a}</option>`
          ).join('')}
        </select>
        <input type="text" class="form-input sc-keys" value="${s.keys}" />
        <button type="button" class="btn-pill btn-secondary sc-del">Remove</button>
      </div>
    `).join('');

    list.querySelectorAll('.shortcut-row').forEach(row => {
      const idx = Number(row.dataset.scIdx);
      const saveRow = () => {
        const current = TRStorage.get('shortcuts', TRStorage.DEFAULTS.shortcuts);
        current[idx] = {
          ...current[idx],
          label: row.querySelector('.sc-label').value.trim() || 'Shortcut',
          action: row.querySelector('.sc-action').value,
          keys: row.querySelector('.sc-keys').value.trim() || 'Ctrl+Alt+X'
        };
        TRStorage.set('shortcuts', current);
        renderShortcutsReferenceTable();
      };
      row.querySelector('.sc-label').addEventListener('change', saveRow);
      row.querySelector('.sc-action').addEventListener('change', saveRow);
      row.querySelector('.sc-keys').addEventListener('change', saveRow);
      row.querySelector('.sc-del').addEventListener('click', () => {
        const current = TRStorage.get('shortcuts', TRStorage.DEFAULTS.shortcuts);
        current.splice(idx, 1);
        TRStorage.set('shortcuts', current);
        renderShortcutsEditor();
        renderShortcutsReferenceTable();
      });
    });
  }

  function renderShortcutsReferenceTable() {
    const tbl = document.getElementById('shortcutsReferenceTable');
    if (!tbl) return;
    const scs = TRStorage.get('shortcuts', TRStorage.DEFAULTS.shortcuts);
    tbl.innerHTML = scs.map(s => `
      <tr><td>${s.label}</td><td><span class="kbd-key">${s.keys}</span></td></tr>
    `).join('');
  }

  function renderSettingsPhotoGrid() {
    const grid = document.getElementById('settingsPhotoGrid');
    if (!grid) return;
    const photos = TRStorage.get('photos', []);
    grid.innerHTML = photos.map(p => `
      <div class="photo-tile">
        <img src="${p.dataUrl}" alt="${p.name}" />
        <div class="photo-tile-foot">
          <span title="${p.name}">${p.name}</span>
          <button type="button" class="btn-pill btn-secondary" style="height:24px;padding:0 7px;font-size:10.5px" data-rm-photo="${p.id}">Del</button>
        </div>
      </div>
    `).join('');
    grid.querySelectorAll('[data-rm-photo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = TRStorage.get('photos', []).filter(p => p.id !== btn.dataset.rmPhoto);
        TRStorage.set('photos', next);
        renderSettingsPhotoGrid();
        if (!activeFileId) renderHome();
      });
    });
  }

  function switchSettingsTab(tabName) {
    document.querySelectorAll('.settings-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.settings-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tabName));
  }

  function openSettings(initialTab = 'themes') {
    TRThemes.renderSelector(document.getElementById('themeGrid'));
    renderCategoryColorSettings();
    populateProfileForm();
    renderShortcutsEditor();
    populateDashboardForm();
    populateBrandingForm();
    renderSettingsPhotoGrid();
    switchSettingsTab(initialTab);
    document.getElementById('settingsModal').classList.add('open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function runShortcutAction(action) {
    if (action === 'search') TRSearch.open();
    else if (action === 'home') showHome();
    else if (action === 'toggleSidebar') {
      const sb = document.getElementById('sidebar');
      setSidebarCollapsed(!sb.classList.contains('collapsed'));
    } else if (action === 'back') {
      TRNavigation.back(key => key === 'home' ? showHome(false) : openLesson(key, false));
    } else if (action === 'forward') {
      TRNavigation.forward(key => key === 'home' ? showHome(false) : openLesson(key, false));
    } else if (action === 'toggleTvMode') TRPresentation.toggle();
    else if (action === 'openSettings') openSettings('themes');
  }

  function matchesCombo(e, comboStr) {
    const parts = String(comboStr || '').toLowerCase().split('+').map(s => s.trim()).filter(Boolean);
    if (!parts.length) return false;
    const keyPart = parts[parts.length - 1];
    const wantCtrl = parts.includes('ctrl') || parts.includes('control');
    const wantShift = parts.includes('shift');
    const wantAlt = parts.includes('alt');
    const actualKey = e.key.toLowerCase();
    return (e.ctrlKey || e.metaKey) === wantCtrl && e.shiftKey === wantShift && e.altKey === wantAlt && actualKey === keyPart;
  }

  function bindEvents() {
    document.getElementById('brandHome').addEventListener('click', () => showHome());
    document.getElementById('navHome').addEventListener('click', () => showHome());
    document.getElementById('homeBtn').addEventListener('click', () => showHome());

    document.getElementById('sidebarProfileBtn').addEventListener('click', () => openSettings('profile'));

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
    document.getElementById('navSettings').addEventListener('click', () => openSettings('themes'));
    document.getElementById('settingsBtn').addEventListener('click', () => openSettings('themes'));
    document.getElementById('closeSettingsBtn').addEventListener('click', () => closeModal('settingsModal'));
    document.getElementById('settingsModal').addEventListener('click', (e) => {
      if (e.target.id === 'settingsModal') closeModal('settingsModal');
    });

    document.querySelectorAll('.settings-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchSettingsTab(btn.dataset.tab));
    });

    document.getElementById('resetColorsBtn').addEventListener('click', () => {
      TRStorage.resetCategoryColors();
      renderCategoryColorSettings();
      renderSidebar();
      if (!activeFileId) renderHome();
    });

    // Profile handlers
    document.getElementById('profileAvatarInput').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const dataUrl = await compressImage(f, 320, 0.78);
      const p = TRStorage.get('profile');
      p.avatar = dataUrl;
      TRStorage.set('profile', p);
      applyBrandingAndProfileUI();
      document.getElementById('profileStatus').textContent = 'DP updated (compressed).';
    });
    document.getElementById('removeAvatarBtn').addEventListener('click', () => {
      const p = TRStorage.get('profile');
      p.avatar = '';
      TRStorage.set('profile', p);
      applyBrandingAndProfileUI();
    });
    document.getElementById('saveProfileBtn').addEventListener('click', () => {
      const p = TRStorage.get('profile');
      p.name = document.getElementById('profName').value.trim() || 'Instructor';
      p.phone = document.getElementById('profPhone').value.trim();
      p.role = document.getElementById('profRole').value.trim();
      p.email = document.getElementById('profEmail').value.trim();
      p.bio = document.getElementById('profBio').value.trim();
      TRStorage.set('profile', p);
      applyBrandingAndProfileUI();
      document.getElementById('profileStatus').textContent = 'Profile saved to LocalStorage.';
    });

    // Shortcuts handlers
    document.getElementById('addShortcutBtn').addEventListener('click', () => {
      const label = document.getElementById('newScLabel').value.trim();
      const action = document.getElementById('newScAction').value;
      const keys = document.getElementById('newScKeys').value.trim();
      if (!label || !keys) {
        document.getElementById('shortcutStatus').textContent = 'Enter both label and key combo.';
        return;
      }
      const scs = TRStorage.get('shortcuts', TRStorage.DEFAULTS.shortcuts);
      scs.push({ id: 'sc-' + Date.now(), label, action, keys, enabled: true });
      TRStorage.set('shortcuts', scs);
      document.getElementById('newScLabel').value = '';
      document.getElementById('newScKeys').value = '';
      renderShortcutsEditor();
      renderShortcutsReferenceTable();
      document.getElementById('shortcutStatus').textContent = 'Shortcut added.';
    });
    document.getElementById('resetShortcutsBtn').addEventListener('click', () => {
      TRStorage.resetShortcuts();
      renderShortcutsEditor();
      renderShortcutsReferenceTable();
      document.getElementById('shortcutStatus').textContent = 'Shortcuts reset to defaults.';
    });

    // Dashboard editor handlers
    document.getElementById('saveDashboardBtn').addEventListener('click', () => {
      TRStorage.set('dashboard', {
        badge: document.getElementById('dashBadge').value.trim() || TRStorage.DEFAULTS.dashboard.badge,
        title: document.getElementById('dashTitle').value.trim() || TRStorage.DEFAULTS.dashboard.title,
        description: document.getElementById('dashDesc').value.trim() || TRStorage.DEFAULTS.dashboard.description
      });
      if (!activeFileId) renderHome();
      document.getElementById('dashboardStatus').textContent = 'Dashboard Home updated.';
    });
    document.getElementById('resetDashboardBtn').addEventListener('click', () => {
      TRStorage.set('dashboard', TRStorage.DEFAULTS.dashboard);
      populateDashboardForm();
      if (!activeFileId) renderHome();
      document.getElementById('dashboardStatus').textContent = 'Dashboard Home reset.';
    });

    // Branding handlers
    document.getElementById('brandLogoInput').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const dataUrl = await compressImage(f, 256, 0.8);
      const b = TRStorage.get('branding');
      b.logoDataUrl = dataUrl;
      TRStorage.set('branding', b);
      applyBrandingAndProfileUI();
      document.getElementById('brandingStatus').textContent = 'App logo updated.';
    });
    document.getElementById('removeBrandLogoBtn').addEventListener('click', () => {
      const b = TRStorage.get('branding');
      b.logoDataUrl = '';
      TRStorage.set('branding', b);
      applyBrandingAndProfileUI();
    });
    document.getElementById('saveBrandingBtn').addEventListener('click', () => {
      const b = TRStorage.get('branding');
      b.appName = document.getElementById('brandNameInput').value.trim() || 'TECH RESCUE';
      b.subtitle = document.getElementById('brandSubInput').value.trim() || 'Desktop Teaching Dashboard';
      TRStorage.set('branding', b);
      applyBrandingAndProfileUI();
      document.getElementById('brandingStatus').textContent = 'Web App Profile saved.';
    });

    // Desktop Photo Upload (compressed)
    document.getElementById('desktopPhotoInput').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const photos = TRStorage.get('photos', []);
      let added = 0;
      for (const f of files) {
        try {
          const dataUrl = await compressImage(f, 1024, 0.72);
          photos.unshift({ id: 'ph-' + Date.now() + '-' + added, name: f.name, dataUrl, createdAt: Date.now() });
          added += 1;
        } catch {
          // skip unreadable file
        }
      }
      const ok = TRStorage.set('photos', photos.slice(0, 24));
      renderSettingsPhotoGrid();
      if (!activeFileId) renderHome();
      document.getElementById('photoStatus').textContent = ok
        ? `Uploaded & compressed ${added} photo(s).`
        : 'Storage quota reached — remove older photos to save more.';
      e.target.value = '';
    });
    document.getElementById('clearPhotosBtn').addEventListener('click', () => {
      TRStorage.set('photos', []);
      renderSettingsPhotoGrid();
      if (!activeFileId) renderHome();
      document.getElementById('photoStatus').textContent = 'All uploaded photos cleared.';
    });

    // Shortcuts modal
    document.getElementById('shortcutsBtn').addEventListener('click', () => {
      renderShortcutsReferenceTable();
      document.getElementById('shortcutsModal').classList.add('open');
    });
    document.getElementById('closeShortcutsBtn').addEventListener('click', () => closeModal('shortcutsModal'));
    document.getElementById('shortcutsModal').addEventListener('click', (e) => {
      if (e.target.id === 'shortcutsModal') closeModal('shortcutsModal');
    });
    document.getElementById('editShortcutsFromModalBtn').addEventListener('click', () => {
      closeModal('shortcutsModal');
      openSettings('shortcuts');
    });

    // Customizable Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (TRPresentation.isPresenting()) TRPresentation.exit();
        closeModal('searchModal');
        closeModal('settingsModal');
        closeModal('shortcutsModal');
        return;
      }
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const scs = TRStorage.get('shortcuts', TRStorage.DEFAULTS.shortcuts);
      for (const sc of scs) {
        if (sc.enabled !== false && matchesCombo(e, sc.keys)) {
          e.preventDefault();
          runShortcutAction(sc.action);
          return;
        }
      }
    });
  }

  async function init() {
    TRThemes.init();
    TRPresentation.init();
    applyBrandingAndProfileUI();
    renderShortcutsReferenceTable();
    setSidebarCollapsed(TRStorage.get('sidebarCollapsed', false));
    bindEvents();

    try {
      const res = await fetch('materials.json');
      if (!res.ok) throw new Error('Failed to load materials.json');
      config = await res.json();
      categories = config.categories || [];
      buildIndex();
      TRSearch.init(getAllFlatFiles, (id) => openLesson(id));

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
    } catch {
      document.getElementById('homeView').innerHTML = `
        <div class="empty-note" style="max-width:560px;margin:40px auto">
          <strong>Configuration Error:</strong> Could not load <code>materials.json</code>.
          Run via a local HTTP server or GitHub Pages.
        </div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
