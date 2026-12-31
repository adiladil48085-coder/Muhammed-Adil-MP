// Tech Rescue — Dashboard Home Customization Editor
const TRDashboardEditor = (() => {
  const DEFAULTS = {
    heroBadge: 'TECH RESCUE • SMARTBOARD SUITE',
    heroTitle: 'Desktop Teaching Dashboard',
    heroDescription: 'Unified classroom & lab console for mobile phone repairing, chip-level power rails, charging circuits, RF network routing, and serial communication protocols.',
    categoriesHeading: 'Training Categories',
    quickAccessHeading: 'Quick Access',
    favoritesHeading: 'Favorites',
    recentHeading: 'Recently Opened',
    showHero: true,
    showQuickAccess: true,
    showCategories: true,
    showFavorites: true,
    showRecent: true,
    quickAccessIds: [],
    customCards: [],
    cardOrder: []
  };

  async function load() {
    const saved = await TRDB.getKV('dashboardConfig', null);
    return { ...DEFAULTS, ...(saved || {}) };
  }

  async function save(cfg) {
    const clean = { ...DEFAULTS, ...cfg };
    await TRDB.setKV('dashboardConfig', clean);
    await TRActivity.log('Dashboard Customized', 'Updated home layout & cards', 'dashboard', false);
    TRActivity.notify('Changes Saved — Dashboard home updated.', 'success');
    return clean;
  }

  async function toggleQuickAccess(itemId) {
    const cfg = await load();
    const set = new Set(cfg.quickAccessIds || []);
    if (set.has(itemId)) set.delete(itemId);
    else set.add(itemId);
    cfg.quickAccessIds = Array.from(set);
    await save(cfg);
    return cfg.quickAccessIds;
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  async function renderView(container) {
    let cfg = await load();

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Dashboard Editor</h1>
          <p class="page-sub">Customize headings, section visibility, and custom cards on the Dashboard Home screen.</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-pill btn-tv" id="deSaveBtn">Save Changes</button>
          <button type="button" class="btn-pill btn-secondary" id="deResetBtn">Restore Defaults</button>
        </div>
      </div>

      <div class="card-panel form-grid">
        <div class="form-field">
          <label>Hero Badge</label>
          <input type="text" id="deBadge" value="${escapeHtml(cfg.heroBadge)}" />
        </div>
        <div class="form-field">
          <label>Welcome Heading</label>
          <input type="text" id="deTitle" value="${escapeHtml(cfg.heroTitle)}" />
        </div>
        <div class="form-field full">
          <label>Welcome Description</label>
          <textarea id="deDesc" rows="2">${escapeHtml(cfg.heroDescription)}</textarea>
        </div>
        <div class="form-field">
          <label>Quick Access Heading</label>
          <input type="text" id="deQaHead" value="${escapeHtml(cfg.quickAccessHeading)}" />
        </div>
        <div class="form-field">
          <label>Categories Heading</label>
          <input type="text" id="deCatHead" value="${escapeHtml(cfg.categoriesHeading)}" />
        </div>
        <div class="form-field full checks-row">
          <label class="checkbox-label"><input type="checkbox" id="visHero" ${cfg.showHero ? 'checked' : ''} /> Hero Banner</label>
          <label class="checkbox-label"><input type="checkbox" id="visQa" ${cfg.showQuickAccess ? 'checked' : ''} /> Quick Access</label>
          <label class="checkbox-label"><input type="checkbox" id="visCat" ${cfg.showCategories ? 'checked' : ''} /> Categories Grid</label>
          <label class="checkbox-label"><input type="checkbox" id="visFav" ${cfg.showFavorites ? 'checked' : ''} /> Favorites</label>
          <label class="checkbox-label"><input type="checkbox" id="visRec" ${cfg.showRecent ? 'checked' : ''} /> Recently Opened</label>
        </div>
      </div>

      <div class="card-panel" style="margin-top:16px">
        <div class="section-heading" style="margin-top:0">
          <h2>Custom Dashboard Cards (${cfg.customCards.length})</h2>
        </div>
        <div class="form-grid" style="margin-bottom:14px">
          <div class="form-field">
            <label>Card Title</label>
            <input type="text" id="ccTitle" placeholder="e.g. Lab Safety Checklist" />
          </div>
          <div class="form-field">
            <label>Accent Color</label>
            <input type="color" id="ccColor" value="#38bdf8" style="height:36px;width:100%" />
          </div>
          <div class="form-field full">
            <label>Card Description</label>
            <input type="text" id="ccDesc" placeholder="Short description or classroom reminder..." />
          </div>
        </div>
        <button type="button" class="btn-pill btn-secondary" id="addCustomCardBtn">+ Add Custom Card</button>

        <div class="mini-list-grid" style="margin-top:14px">
          ${cfg.customCards.map((c, idx) => `
            <div class="mini-card" style="--cat-color:${c.color || '#38bdf8'}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="mini-card-title">${escapeHtml(c.title)}</span>
                <button type="button" class="btn-pill btn-secondary" data-del-card="${idx}" style="height:24px;padding:0 8px;font-size:11px">Remove</button>
              </div>
              <span class="activity-detail">${escapeHtml(c.description || '')}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const collect = () => ({
      ...cfg,
      heroBadge: container.querySelector('#deBadge').value.trim(),
      heroTitle: container.querySelector('#deTitle').value.trim(),
      heroDescription: container.querySelector('#deDesc').value.trim(),
      quickAccessHeading: container.querySelector('#deQaHead').value.trim(),
      categoriesHeading: container.querySelector('#deCatHead').value.trim(),
      showHero: container.querySelector('#visHero').checked,
      showQuickAccess: container.querySelector('#visQa').checked,
      showCategories: container.querySelector('#visCat').checked,
      showFavorites: container.querySelector('#visFav').checked,
      showRecent: container.querySelector('#visRec').checked
    });

    container.querySelector('#addCustomCardBtn').onclick = async () => {
      const title = container.querySelector('#ccTitle').value.trim();
      if (!title) return TRActivity.notify('Enter a card title first.', 'warn');
      cfg = collect();
      cfg.customCards.push({
        id: 'card_' + Date.now(),
        title,
        description: container.querySelector('#ccDesc').value.trim(),
        color: container.querySelector('#ccColor').value
      });
      await save(cfg);
      renderView(container);
    };

    container.querySelectorAll('[data-del-card]').forEach(btn => {
      btn.onclick = async () => {
        const idx = Number(btn.dataset.delCard);
        const removed = cfg.customCards[idx];
        if (!removed) return;
        await TRRecycleBin.moveToBin('card', removed.id, removed.title, removed);
        cfg.customCards.splice(idx, 1);
        await save(cfg);
        renderView(container);
      };
    });

    container.querySelector('#deSaveBtn').onclick = async () => {
      cfg = collect();
      await save(cfg);
      if (window.TRApp?.refreshHome) window.TRApp.refreshHome();
    };

    container.querySelector('#deResetBtn').onclick = async () => {
      if (!confirm('Restore default Dashboard Home layout?')) return;
      cfg = { ...DEFAULTS };
      await save(cfg);
      renderView(container);
      if (window.TRApp?.refreshHome) window.TRApp.refreshHome();
    };
  }

  return { DEFAULTS, load, save, toggleQuickAccess, renderView };
})();
