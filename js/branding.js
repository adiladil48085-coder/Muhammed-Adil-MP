// Tech Rescue — Web App Branding Manager
const TRBranding = (() => {
  const DEFAULTS = {
    appName: 'TECH RESCUE',
    subtitle: 'Desktop Teaching Dashboard',
    description: 'Unified classroom & lab console for mobile phone repairing, chip-level power rails, charging circuits, RF network routing, and serial communication protocols.',
    tabTitle: 'TECH RESCUE — Desktop Teaching Dashboard',
    welcomeHeading: 'Desktop Teaching Dashboard',
    welcomeMessage: 'Ready for smartboard & projector instruction.',
    logoDataUrl: '',
    faviconDataUrl: ''
  };

  let draft = null;

  async function load() {
    const saved = await TRDB.getKV('branding', null);
    return { ...DEFAULTS, ...(saved || {}) };
  }

  function applyToDOM(b) {
    document.title = b.tabTitle || `${b.appName} — ${b.subtitle}`;
    const nameEl = document.querySelector('.brand-name');
    const subEl = document.querySelector('.brand-sub');
    const logoEl = document.querySelector('.brand-logo');
    if (nameEl) nameEl.textContent = b.appName || DEFAULTS.appName;
    if (subEl) subEl.textContent = b.subtitle || DEFAULTS.subtitle;
    if (logoEl) {
      if (b.logoDataUrl) {
        logoEl.innerHTML = `<img src="${b.logoDataUrl}" alt="Logo" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" />`;
        logoEl.style.background = 'transparent';
      } else {
        logoEl.textContent = (b.appName || 'TR').slice(0, 2).toUpperCase();
        logoEl.style.background = '';
      }
    }
    if (b.faviconDataUrl) {
      let link = document.querySelector('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = b.faviconDataUrl;
    }
  }

  async function save(data) {
    const clean = { ...DEFAULTS, ...data };
    await TRDB.setKV('branding', clean);
    applyToDOM(clean);
    await TRActivity.log('Branding Updated', clean.appName, 'branding', false);
    TRActivity.notify('Changes Saved — App branding updated.', 'success');
    return clean;
  }

  async function reset() {
    const def = { ...DEFAULTS };
    await TRDB.setKV('branding', def);
    applyToDOM(def);
    await TRActivity.log('Branding Reset', 'Restored default Tech Rescue branding', 'branding', false);
    TRActivity.notify('Settings Restored — Default branding applied.', 'info');
    return def;
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  async function renderView(container) {
    const saved = await load();
    if (!draft) draft = { ...saved };

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>App Branding</h1>
          <p class="page-sub">Customize application name, logo, favicon, and browser tab title without touching source files.</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-pill btn-secondary" id="brPreviewBtn">Live Preview</button>
          <button type="button" class="btn-pill btn-tv" id="brSaveBtn">Save Changes</button>
          <button type="button" class="btn-pill btn-secondary" id="brCancelBtn">Cancel</button>
          <button type="button" class="btn-pill btn-secondary" id="brResetBtn">Restore Defaults</button>
        </div>
      </div>

      <div class="card-panel form-grid">
        <div class="form-field">
          <label>Application Name</label>
          <input type="text" id="bAppName" value="${escapeHtml(draft.appName)}" />
        </div>
        <div class="form-field">
          <label>Subtitle</label>
          <input type="text" id="bSubtitle" value="${escapeHtml(draft.subtitle)}" />
        </div>
        <div class="form-field full">
          <label>Browser Tab Title</label>
          <input type="text" id="bTabTitle" value="${escapeHtml(draft.tabTitle)}" />
        </div>
        <div class="form-field full">
          <label>Application Description</label>
          <textarea id="bDesc" rows="2">${escapeHtml(draft.description)}</textarea>
        </div>
        <div class="form-field">
          <label>Application Logo</label>
          <div class="btn-row">
            <label class="btn-pill btn-secondary" style="cursor:pointer">
              Upload Logo
              <input type="file" id="bLogoFile" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden />
            </label>
            ${draft.logoDataUrl ? `<button type="button" class="btn-pill btn-secondary" id="bRemoveLogo">Remove Logo</button>` : ''}
          </div>
        </div>
        <div class="form-field">
          <label>Favicon</label>
          <div class="btn-row">
            <label class="btn-pill btn-secondary" style="cursor:pointer">
              Upload Favicon
              <input type="file" id="bFavFile" accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml" hidden />
            </label>
            ${draft.faviconDataUrl ? `<button type="button" class="btn-pill btn-secondary" id="bRemoveFav">Remove Favicon</button>` : ''}
          </div>
        </div>
      </div>
    `;

    const readForm = () => ({
      ...draft,
      appName: container.querySelector('#bAppName').value.trim() || DEFAULTS.appName,
      subtitle: container.querySelector('#bSubtitle').value.trim() || DEFAULTS.subtitle,
      tabTitle: container.querySelector('#bTabTitle').value.trim() || DEFAULTS.tabTitle,
      description: container.querySelector('#bDesc').value.trim()
    });

    container.querySelector('#brPreviewBtn').onclick = () => {
      draft = readForm();
      applyToDOM(draft);
      TRActivity.notify('Preview applied (click Save Changes to persist).', 'info');
    };
    container.querySelector('#brSaveBtn').onclick = async () => {
      draft = readForm();
      await save(draft);
      if (window.TRApp?.refreshHome) window.TRApp.refreshHome();
    };
    container.querySelector('#brCancelBtn').onclick = async () => {
      draft = await load();
      applyToDOM(draft);
      renderView(container);
    };
    container.querySelector('#brResetBtn').onclick = async () => {
      if (!confirm('Restore default Tech Rescue branding?')) return;
      draft = await reset();
      renderView(container);
      if (window.TRApp?.refreshHome) window.TRApp.refreshHome();
    };
    container.querySelector('#bLogoFile')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { draft.logoDataUrl = r.result; renderView(container); };
      r.readAsDataURL(f);
    });
    container.querySelector('#bFavFile')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { draft.faviconDataUrl = r.result; renderView(container); };
      r.readAsDataURL(f);
    });
    container.querySelector('#bRemoveLogo')?.addEventListener('click', () => { draft.logoDataUrl = ''; renderView(container); });
    container.querySelector('#bRemoveFav')?.addEventListener('click', () => { draft.faviconDataUrl = ''; renderView(container); });
  }

  return { DEFAULTS, load, applyToDOM, save, reset, renderView };
})();
