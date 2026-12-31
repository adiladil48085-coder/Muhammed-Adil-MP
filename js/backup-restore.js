// Tech Rescue — Backup, Restore & GitHub Bundle Export
const TRBackupRestore = (() => {
  async function buildBackupPayload(options = {}) {
    const includeProfile = options.includeProfile !== false;
    const includeNotes = options.includeNotes !== false;
    const includeFiles = options.includeFiles !== false;

    const [profile, branding, dashboard, shortcuts, folders, files, notes] = await Promise.all([
      includeProfile ? TRProfile.load() : Promise.resolve(null),
      TRBranding.load(),
      TRDashboardEditor.load(),
      TRShortcuts.load(),
      TRFolderManager.list(),
      includeFiles ? TRDB.getAll('files') : Promise.resolve([]),
      includeNotes ? TRDB.getAll('notes') : Promise.resolve([])
    ]);

    const encodedFiles = files.map(f => ({
      ...f,
      dataBase64: arrayBufferToBase64(f.data)
    }));
    encodedFiles.forEach(f => delete f.data);

    return {
      schema: 'tech-rescue-backup-v1',
      exportedAt: new Date().toISOString(),
      favorites: TRStorage.get('favorites', []),
      recent: TRStorage.get('recent', []),
      categoryColors: TRStorage.get('categoryColors', {}),
      theme: TRStorage.get('theme', 'midnight-black'),
      profile,
      branding,
      dashboard,
      shortcuts,
      folders,
      notes,
      files: encodedFiles
    };
  }

  function arrayBufferToBase64(buf) {
    if (!buf) return '';
    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToArrayBuffer(b64) {
    const bin = atob(b64 || '');
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  async function downloadBackupJson(options) {
    const payload = await buildBackupPayload(options);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tech-rescue-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    await TRActivity.log('Backup Exported', 'Downloaded JSON backup bundle', 'backup', false);
    TRActivity.notify('Backup JSON downloaded.', 'success');
  }

  async function restoreFromJsonFile(file) {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!data || data.schema !== 'tech-rescue-backup-v1') {
      throw new Error('Invalid backup file format (expected tech-rescue-backup-v1).');
    }
    if (data.profile) await TRDB.setKV('profile', data.profile);
    if (data.branding) { await TRDB.setKV('branding', data.branding); TRBranding.applyToDOM(data.branding); }
    if (data.dashboard) await TRDB.setKV('dashboardConfig', data.dashboard);
    if (data.shortcuts) await TRDB.setKV('shortcuts', data.shortcuts);
    if (Array.isArray(data.folders)) {
      for (const f of data.folders) await TRDB.put('folders', f);
    }
    if (Array.isArray(data.notes)) {
      for (const n of data.notes) await TRDB.put('notes', n);
    }
    if (Array.isArray(data.files)) {
      for (const f of data.files) {
        const rec = { ...f, data: base64ToArrayBuffer(f.dataBase64) };
        delete rec.dataBase64;
        await TRDB.put('files', rec);
      }
    }
    if (Array.isArray(data.favorites)) TRStorage.set('favorites', data.favorites);
    if (Array.isArray(data.recent)) TRStorage.set('recent', data.recent);
    if (data.categoryColors) TRStorage.set('categoryColors', data.categoryColors);
    if (data.theme) TRThemes.apply(data.theme);

    await TRActivity.log('Backup Restored', file.name, 'backup', false);
    TRActivity.notify('Settings Restored — Backup imported.', 'success');
  }

  async function exportMaterialsConfigJson() {
    const [res, folders] = await Promise.all([fetch('materials.json'), TRFolderManager.list()]);
    const baseCfg = res.ok ? await res.json() : { categories: [] };
    const merged = {
      ...baseCfg,
      exportedAt: new Date().toISOString(),
      customFolders: folders
    };
    const blob = new Blob([JSON.stringify(merged, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'materials-updated.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    TRActivity.notify('Exported materials-updated.json for GitHub.', 'success');
  }

  async function renderView(container) {
    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Backup, Restore &amp; GitHub Publishing</h1>
          <p class="page-sub">GitHub Pages is static hosting — local changes are not auto-pushed. Export JSON/config bundles or use optional GitHub sync.</p>
        </div>
      </div>

      <div class="privacy-banner">
        <strong>Publishing Workflow:</strong>
        <strong>Method A (Recommended, Zero Backend):</strong> Export your backup JSON or updated <code>materials.json</code>, commit to your GitHub repo, and let GitHub Pages publish.
        <strong>Method B (Optional Repo Sync):</strong> Configure repository metadata below (never paste PATs in browser code).
      </div>

      <div class="card-panel" style="margin-bottom:16px">
        <h2 style="font-size:15px;margin-bottom:10px">Method A — Local Backup &amp; Export</h2>
        <div class="checks-row" style="margin-bottom:12px">
          <label class="checkbox-label"><input type="checkbox" id="expProfile" checked /> Include Profile</label>
          <label class="checkbox-label"><input type="checkbox" id="expNotes" checked /> Include Notes</label>
          <label class="checkbox-label"><input type="checkbox" id="expFiles" checked /> Include Uploaded Files</label>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-pill btn-tv" id="dlBackupBtn">Download Backup JSON</button>
          <button type="button" class="btn-pill btn-secondary" id="dlMaterialsBtn">Export materials-updated.json</button>
          <label class="btn-pill btn-secondary" style="cursor:pointer">
            Restore from Backup JSON
            <input type="file" id="restoreFileInput" accept="application/json,.json" hidden />
          </label>
        </div>
      </div>

      <div id="githubSyncMount"></div>
    `;

    container.querySelector('#dlBackupBtn').onclick = () => downloadBackupJson({
      includeProfile: container.querySelector('#expProfile').checked,
      includeNotes: container.querySelector('#expNotes').checked,
      includeFiles: container.querySelector('#expFiles').checked
    });
    container.querySelector('#dlMaterialsBtn').onclick = exportMaterialsConfigJson;
    container.querySelector('#restoreFileInput').onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (!confirm('Restore data from this backup file? Existing matching IDs may be updated.')) return;
      try {
        await restoreFromJsonFile(f);
        if (window.TRApp?.refreshHome) window.TRApp.refreshHome();
      } catch (err) {
        TRActivity.notify(err.message || 'Invalid backup file.', 'warn');
      }
    };

    TRGitHubSync.renderCard(container.querySelector('#githubSyncMount'));
  }

  return { buildBackupPayload, downloadBackupJson, restoreFromJsonFile, exportMaterialsConfigJson, renderView };
})();
