// ==========================================================================
// TECH RESCUE — Additional Settings & Customization Module (js/addons.js)
// Features:
//   1. Profile Tab (DP upload, Name, Phone, Email, Role/Bio)
//   2. Custom Shortcuts (Edit existing + Add / Delete custom shortcuts)
//   3. Dashboard Home Editor (Edit badge, heading, description)
//   4. Web App Branding (Edit Logo image & Web App Name / Subtitle)
//   5. Desktop Photo Uploads (Low-size compressed local images via LocalStorage)
// ==========================================================================

(() => {
  const STORE_KEY = 'tech_rescue_addons_v1';
  const MAX_PHOTO_KB = 400; // Recommended low-size upload limit for LocalStorage safety

  const DEFAULT_DATA = {
    profile: {
      name: 'Muhammed Adil MP',
      phone: '',
      email: '',
      role: 'Technical Instructor',
      bio: '',
      avatar: ''
    },
    branding: {
      appName: 'TECH RESCUE',
      appSub: 'Desktop Teaching Dashboard',
      logoText: 'TR',
      logoImg: ''
    },
    home: {
      badge: 'TECH RESCUE • SMARTBOARD SUITE',
      title: 'Desktop Teaching Dashboard',
      desc: 'Unified classroom & lab console for mobile phone repairing, chip-level power rails, charging circuits, RF network routing, and serial communication protocols.'
    },
    shortcuts: [
      { id: 'sc-search', label: 'Open Global Search', keys: 'Ctrl + K', builtin: true },
      { id: 'sc-home', label: 'Dashboard Home', keys: 'Ctrl + H', builtin: true },
      { id: 'sc-sidebar', label: 'Collapse / Expand Sidebar', keys: 'Ctrl + B', builtin: true },
      { id: 'sc-prev', label: 'Previous Lesson', keys: 'Alt + Left', builtin: true },
      { id: 'sc-next', label: 'Next Lesson', keys: 'Alt + Right', builtin: true },
      { id: 'sc-fs', label: 'Browser Fullscreen', keys: 'F11', builtin: true },
      { id: 'sc-esc', label: 'Exit Presentation / Modal', keys: 'Esc', builtin: true }
    ],
    photos: []
  };

  function loadData() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return structuredClone(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return {
        profile: { ...DEFAULT_DATA.profile, ...(parsed.profile || {}) },
        branding: { ...DEFAULT_DATA.branding, ...(parsed.branding || {}) },
        home: { ...DEFAULT_DATA.home, ...(parsed.home || {}) },
        shortcuts: Array.isArray(parsed.shortcuts) && parsed.shortcuts.length ? parsed.shortcuts : structuredClone(DEFAULT_DATA.shortcuts),
        photos: Array.isArray(parsed.photos) ? parsed.photos : []
      };
    } catch {
      return structuredClone(DEFAULT_DATA);
    }
  }

  let state = loadData();

  function saveData(msg) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      applyAll();
      if (msg) showToast(msg);
      return true;
    } catch (e) {
      showToast('Storage full! Remove old photos or upload smaller images.');
      return false;
    }
  }

  function showToast(text) {
    const existing = document.querySelector('.tr-toast');
    if (existing) existing.remove();
    const t = document.createElement('div');
    t.className = 'tr-toast';
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  function compressImage(file, maxDim = 640, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({ dataUrl, approxKB: Math.round((dataUrl.length * 0.75) / 1024) });
        };
        img.onerror = () => reject(new Error('Could not decode image.'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
  }

  function getInitials(name) {
    return (name || 'TR')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(w => w[0]?.toUpperCase() || '')
      .join('') || 'TR';
  }

  function applyBranding() {
    const b = state.branding;
    const nameEl = document.querySelector('.brand-name');
    const subEl = document.querySelector('.brand-sub');
    const logoEl = document.querySelector('.brand-logo');
    if (nameEl) nameEl.textContent = b.appName || 'TECH RESCUE';
    if (subEl) subEl.textContent = b.appSub || 'Desktop Teaching Dashboard';
    if (logoEl) {
      if (b.logoImg) {
        logoEl.innerHTML = `<img src="${b.logoImg}" alt="Logo" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" />`;
      } else {
        logoEl.textContent = b.logoText || 'TR';
      }
    }
    document.title = `${b.appName || 'TECH RESCUE'} — ${b.appSub || 'Desktop Teaching Dashboard'}`;
  }

  function applySidebarProfile() {
    const footer = document.querySelector('.sidebar-footer');
    if (!footer) return;
    let card = document.getElementById('trSidebarProfile');
    if (!card) {
      card = document.createElement('div');
      card.id = 'trSidebarProfile';
      card.className = 'tr-sidebar-profile';
      card.title = 'Open Profile Settings';
      card.addEventListener('click', () => {
        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) settingsBtn.click();
        setTimeout(() => switchAddonTab('profile'), 40);
      });
      footer.prepend(card);
    }
    const p = state.profile;
    card.innerHTML = `
      <div class="tr-sidebar-avatar">
        ${p.avatar ? `<img src="${p.avatar}" alt="${p.name}" />` : getInitials(p.name)}
      </div>
      <div class="tr-sidebar-profile-text">
        <span class="tr-sidebar-profile-name">${p.name || 'User Profile'}</span>
        <span class="tr-sidebar-profile-sub">${p.phone || p.role || 'Tap to edit profile'}</span>
      </div>
    `;
  }

  function applyHomeTexts() {
    const h = state.home;
    const badge = document.querySelector('.home-hero .hero-badge');
    const title = document.querySelector('.home-hero .hero-title');
    const desc = document.querySelector('.home-hero .hero-desc');
    if (badge && h.badge) badge.textContent = h.badge;
    if (title && h.title) title.textContent = h.title;
    if (desc && h.desc) desc.textContent = h.desc;
  }

  function applyShortcutsTable() {
    const table = document.querySelector('#shortcutsModal .shortcut-table');
    if (!table) return;
    table.innerHTML = state.shortcuts.map(sc => `
      <tr>
        <td>${sc.label}</td>
        <td><span class="kbd-key">${sc.keys}</span></td>
      </tr>
    `).join('');
  }

  function applyAll() {
    applyBranding();
    applySidebarProfile();
    applyHomeTexts();
    applyShortcutsTable();
  }

  function switchAddonTab(tabId) {
    document.querySelectorAll('.tr-addon-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.tr-addon-panel').forEach(panel => {
      panel.classList.toggle('active', panel.dataset.panel === tabId);
    });
    if (tabId === 'profile') renderProfilePanel();
    if (tabId === 'shortcuts') renderShortcutsPanel();
    if (tabId === 'dashboard') renderDashboardPanel();
    if (tabId === 'branding') renderBrandingPanel();
    if (tabId === 'uploads') renderUploadsPanel();
  }

  function injectSettingsTabs() {
    const modalBody = document.querySelector('#settingsModal .modal-body');
    if (!modalBody || document.getElementById('trAddonTabs')) return;

    // Wrap existing theme/color HTML into a "themes" panel
    const existingChildren = Array.from(modalBody.childNodes);
    const themesPanel = document.createElement('div');
    themesPanel.className = 'tr-addon-panel active';
    themesPanel.dataset.panel = 'themes';
    existingChildren.forEach(node => themesPanel.appendChild(node));

    const tabsBar = document.createElement('div');
    tabsBar.id = 'trAddonTabs';
    tabsBar.className = 'tr-addon-tabs';
    tabsBar.innerHTML = `
      <button type="button" class="tr-addon-tab active" data-tab="themes">Themes</button>
      <button type="button" class="tr-addon-tab" data-tab="profile">Profile</button>
      <button type="button" class="tr-addon-tab" data-tab="shortcuts">Shortcuts</button>
      <button type="button" class="tr-addon-tab" data-tab="dashboard">Dashboard Home</button>
      <button type="button" class="tr-addon-tab" data-tab="branding">Web App Logo</button>
      <button type="button" class="tr-addon-tab" data-tab="uploads">Photos Upload</button>
    `;

    modalBody.innerHTML = '';
    modalBody.appendChild(tabsBar);
    modalBody.appendChild(themesPanel);

    ['profile', 'shortcuts', 'dashboard', 'branding', 'uploads'].forEach(id => {
      const p = document.createElement('div');
      p.className = 'tr-addon-panel';
      p.dataset.panel = id;
      p.id = `trPanel_${id}`;
      modalBody.appendChild(p);
    });

    tabsBar.querySelectorAll('.tr-addon-tab').forEach(btn => {
      btn.addEventListener('click', () => switchAddonTab(btn.dataset.tab));
    });
  }

  // ---------- 1. PROFILE PANEL ----------
  function renderProfilePanel() {
    const el = document.getElementById('trPanel_profile');
    if (!el) return;
    const p = state.profile;
    el.innerHTML = `
      <div class="tr-avatar-row">
        <div class="tr-avatar-preview" id="trProfileAvatarPrev">
          ${p.avatar ? `<img src="${p.avatar}" alt="DP" />` : getInitials(p.name)}
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <div style="font-size:13px;font-weight:600">Profile Picture (DP)</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <label class="btn-pill btn-secondary" style="cursor:pointer">
              Upload DP
              <input type="file" id="trDpFile" accept="image/*" style="display:none" />
            </label>
            ${p.avatar ? `<button type="button" class="tr-btn-danger" id="trDpRemove">Remove</button>` : ''}
          </div>
          <span style="font-size:11px;color:var(--text-muted)">Auto-compressed to fit offline browser storage.</span>
        </div>
      </div>

      <div class="tr-form-grid">
        <div class="tr-field">
          <label>Full Name</label>
          <input class="tr-input" id="trProfName" value="${p.name}" placeholder="Enter your name" />
        </div>
        <div class="tr-field">
          <label>Phone Number</label>
          <input class="tr-input" id="trProfPhone" value="${p.phone}" placeholder="+91 98765 43210" />
        </div>
        <div class="tr-field">
          <label>Email</label>
          <input class="tr-input" id="trProfEmail" type="email" value="${p.email}" placeholder="you@example.com" />
        </div>
        <div class="tr-field">
          <label>Role / Designation</label>
          <input class="tr-input" id="trProfRole" value="${p.role}" placeholder="Technical Instructor" />
        </div>
      </div>
      <div class="tr-field" style="margin-bottom:14px">
        <label>Bio / Institute Details</label>
        <textarea class="tr-textarea" id="trProfBio" placeholder="Academy name, address, or short bio...">${p.bio}</textarea>
      </div>
      <button type="button" class="btn-pill btn-tv" id="trSaveProfile">Save Profile</button>
    `;

    el.querySelector('#trDpFile').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const res = await compressImage(file, 320, 0.8);
        state.profile.avatar = res.dataUrl;
        saveData(`Profile DP updated (~${res.approxKB} KB)`);
        renderProfilePanel();
      } catch (err) {
        showToast(err.message);
      }
    });

    el.querySelector('#trDpRemove')?.addEventListener('click', () => {
      state.profile.avatar = '';
      saveData('Profile DP removed');
      renderProfilePanel();
    });

    el.querySelector('#trSaveProfile').addEventListener('click', () => {
      state.profile.name = el.querySelector('#trProfName').value.trim();
      state.profile.phone = el.querySelector('#trProfPhone').value.trim();
      state.profile.email = el.querySelector('#trProfEmail').value.trim();
      state.profile.role = el.querySelector('#trProfRole').value.trim();
      state.profile.bio = el.querySelector('#trProfBio').value.trim();
      saveData('Profile saved successfully!');
    });
  }

  // ---------- 2. SHORTCUTS PANEL ----------
  function renderShortcutsPanel() {
    const el = document.getElementById('trPanel_shortcuts');
    if (!el) return;
    el.innerHTML = `
      <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">
        Edit existing shortcuts or add new custom shortcuts. Changes update the Keyboard Shortcuts modal immediately.
      </p>
      <div id="trShortcutList">
        ${state.shortcuts.map((sc, i) => `
          <div class="tr-shortcut-row" data-idx="${i}">
            <input class="tr-input sc-label" value="${sc.label}" placeholder="Action name" />
            <input class="tr-input sc-keys" value="${sc.keys}" placeholder="e.g. Ctrl + P" />
            <button type="button" class="tr-btn-danger sc-del" title="Delete shortcut">Delete</button>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button type="button" class="btn-pill btn-secondary" id="trAddShortcut">+ Add Shortcut</button>
        <button type="button" class="btn-pill btn-tv" id="trSaveShortcuts">Save Shortcuts</button>
        <button type="button" class="btn-pill btn-secondary" id="trResetShortcuts">Reset Defaults</button>
      </div>
    `;

    el.querySelectorAll('.sc-del').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.target.closest('.tr-shortcut-row').dataset.idx, 10);
        state.shortcuts.splice(idx, 1);
        renderShortcutsPanel();
      });
    });

    el.querySelector('#trAddShortcut').addEventListener('click', () => {
      state.shortcuts.push({ id: 'sc-' + Date.now(), label: 'New Action', keys: 'Ctrl + Shift + X', builtin: false });
      renderShortcutsPanel();
    });

    el.querySelector('#trSaveShortcuts').addEventListener('click', () => {
      const rows = el.querySelectorAll('.tr-shortcut-row');
      state.shortcuts = Array.from(rows).map((r, i) => ({
        id: state.shortcuts[i]?.id || ('sc-' + Date.now() + i),
        label: r.querySelector('.sc-label').value.trim() || 'Action',
        keys: r.querySelector('.sc-keys').value.trim() || 'None',
        builtin: state.shortcuts[i]?.builtin || false
      }));
      saveData('Shortcuts saved!');
    });

    el.querySelector('#trResetShortcuts').addEventListener('click', () => {
      state.shortcuts = structuredClone(DEFAULT_DATA.shortcuts);
      saveData('Shortcuts reset to defaults');
      renderShortcutsPanel();
    });
  }

  // ---------- 3. DASHBOARD HOME EDITOR ----------
  function renderDashboardPanel() {
    const el = document.getElementById('trPanel_dashboard');
    if (!el) return;
    const h = state.home;
    el.innerHTML = `
      <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">
        Customize the Dashboard Home screen badge, main heading, and welcome description.
      </p>
      <div class="tr-field" style="margin-bottom:10px">
        <label>Top Badge Text</label>
        <input class="tr-input" id="trHomeBadge" value="${h.badge}" />
      </div>
      <div class="tr-field" style="margin-bottom:10px">
        <label>Main Heading</label>
        <input class="tr-input" id="trHomeTitle" value="${h.title}" />
      </div>
      <div class="tr-field" style="margin-bottom:14px">
        <label>Description Text</label>
        <textarea class="tr-textarea" id="trHomeDesc">${h.desc}</textarea>
      </div>
      <div style="display:flex;gap:8px">
        <button type="button" class="btn-pill btn-tv" id="trSaveHome">Save Home Screen</button>
        <button type="button" class="btn-pill btn-secondary" id="trResetHome">Reset Default</button>
      </div>
    `;

    el.querySelector('#trSaveHome').addEventListener('click', () => {
      state.home.badge = el.querySelector('#trHomeBadge').value.trim();
      state.home.title = el.querySelector('#trHomeTitle').value.trim();
      state.home.desc = el.querySelector('#trHomeDesc').value.trim();
      saveData('Dashboard Home updated!');
    });

    el.querySelector('#trResetHome').addEventListener('click', () => {
      state.home = structuredClone(DEFAULT_DATA.home);
      saveData('Dashboard Home reset');
      renderDashboardPanel();
    });
  }

  // ---------- 4. WEB APP LOGO & NAME ----------
  function renderBrandingPanel() {
    const el = document.getElementById('trPanel_branding');
    if (!el) return;
    const b = state.branding;
    el.innerHTML = `
      <div class="tr-avatar-row">
        <div class="tr-avatar-preview" style="border-radius:10px">
          ${b.logoImg ? `<img src="${b.logoImg}" alt="Logo" />` : (b.logoText || 'TR')}
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <div style="font-size:13px;font-weight:600">Web App Logo</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <label class="btn-pill btn-secondary" style="cursor:pointer">
              Upload Logo
              <input type="file" id="trLogoFile" accept="image/*" style="display:none" />
            </label>
            ${b.logoImg ? `<button type="button" class="tr-btn-danger" id="trLogoRemove">Remove Image</button>` : ''}
          </div>
        </div>
      </div>

      <div class="tr-form-grid">
        <div class="tr-field">
          <label>Web App Name</label>
          <input class="tr-input" id="trBrandName" value="${b.appName}" />
        </div>
        <div class="tr-field">
          <label>Subtitle</label>
          <input class="tr-input" id="trBrandSub" value="${b.appSub}" />
        </div>
        <div class="tr-field">
          <label>Short Logo Text (if no image)</label>
          <input class="tr-input" id="trBrandText" maxlength="4" value="${b.logoText}" />
        </div>
      </div>
      <div style="display:flex;gap:8px">
        <button type="button" class="btn-pill btn-tv" id="trSaveBrand">Save Branding</button>
        <button type="button" class="btn-pill btn-secondary" id="trResetBrand">Reset Default</button>
      </div>
    `;

    el.querySelector('#trLogoFile').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const res = await compressImage(file, 256, 0.85);
        state.branding.logoImg = res.dataUrl;
        saveData(`Web App logo updated (~${res.approxKB} KB)`);
        renderBrandingPanel();
      } catch (err) {
        showToast(err.message);
      }
    });

    el.querySelector('#trLogoRemove')?.addEventListener('click', () => {
      state.branding.logoImg = '';
      saveData('Logo image removed');
      renderBrandingPanel();
    });

    el.querySelector('#trSaveBrand').addEventListener('click', () => {
      state.branding.appName = el.querySelector('#trBrandName').value.trim() || 'TECH RESCUE';
      state.branding.appSub = el.querySelector('#trBrandSub').value.trim() || 'Desktop Teaching Dashboard';
      state.branding.logoText = el.querySelector('#trBrandText').value.trim() || 'TR';
      saveData('Web App branding saved!');
    });

    el.querySelector('#trResetBrand').addEventListener('click', () => {
      state.branding = structuredClone(DEFAULT_DATA.branding);
      saveData('Branding reset to default');
      renderBrandingPanel();
    });
  }

  // ---------- 5. LOW-SIZE DESKTOP PHOTOS UPLOAD ----------
  function renderUploadsPanel() {
    const el = document.getElementById('trPanel_uploads');
    if (!el) return;
    const totalKB = state.photos.reduce((sum, p) => sum + (p.kb || 0), 0);
    el.innerHTML = `
      <div class="tr-upload-zone">
        <div style="font-size:13.5px;font-weight:600;margin-bottom:4px">Upload Low-Size Photos from Desktop</div>
        <p style="font-size:11.5px;color:var(--text-muted);margin-bottom:10px">
          Images are auto-compressed to save browser space (max ~${MAX_PHOTO_KB} KB each recommended).
        </p>
        <label class="btn-pill btn-tv" style="cursor:pointer;display:inline-flex">
          + Choose Photo(s)
          <input type="file" id="trPhotosInput" accept="image/*" multiple style="display:none" />
        </label>
        <div style="font-size:11px;color:var(--text-secondary);margin-top:8px">
          Stored: ${state.photos.length} photo(s) • ~${totalKB} KB used
        </div>
      </div>

      ${state.photos.length ? `
        <div class="tr-gallery-grid">
          ${state.photos.map((ph, idx) => `
            <div class="tr-gallery-card">
              <img src="${ph.dataUrl}" alt="${ph.name}" />
              <button type="button" class="tr-gallery-del" data-del-photo="${idx}" title="Delete photo">&times;</button>
              <div class="tr-gallery-meta" title="${ph.name}">${ph.name} (~${ph.kb} KB)</div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="empty-note">No photos uploaded yet.</div>`}
    `;

    el.querySelector('#trPhotosInput').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      let added = 0;
      for (const f of files) {
        try {
          const res = await compressImage(f, 800, 0.72);
          state.photos.unshift({
            id: 'ph-' + Date.now() + '-' + added,
            name: f.name,
            kb: res.approxKB,
            dataUrl: res.dataUrl
          });
          added++;
        } catch (err) {
          showToast(err.message);
        }
      }
      if (added > 0) {
        saveData(`${added} photo(s) uploaded!`);
        renderUploadsPanel();
      }
    });

    el.querySelectorAll('[data-del-photo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.delPhoto, 10);
        state.photos.splice(idx, 1);
        saveData('Photo removed');
        renderUploadsPanel();
      });
    });
  }

  // Re-apply Home Screen texts whenever user navigates back to Dashboard Home
  function observeHomeView() {
    const homeView = document.getElementById('homeView');
    if (!homeView) return;
    const obs = new MutationObserver(() => applyHomeTexts());
    obs.observe(homeView, { childList: true });
  }

  function init() {
    injectSettingsTabs();
    applyAll();
    observeHomeView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
