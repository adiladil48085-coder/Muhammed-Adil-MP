// Tech Rescue — Recycle Bin Management
const TRRecycleBin = (() => {
  async function moveToBin(kind, originalId, title, payload) {
    const entry = {
      id: 'bin_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      kind,
      originalId,
      title,
      payload,
      deletedAt: new Date().toISOString()
    };
    await TRDB.put('recycle', entry);
    return entry;
  }

  async function list() {
    const items = await TRDB.getAll('recycle');
    return items.sort((a, b) => (b.deletedAt || '').localeCompare(a.deletedAt || ''));
  }

  async function restore(binId) {
    const entry = await TRDB.get('recycle', binId);
    if (!entry) return;
    if (entry.kind === 'file') await TRDB.put('files', entry.payload);
    else if (entry.kind === 'folder') await TRDB.put('folders', entry.payload);
    else if (entry.kind === 'note') await TRDB.put('notes', entry.payload);
    else if (entry.kind === 'shortcut') {
      const sc = await TRShortcuts.load();
      sc.push(entry.payload);
      await TRDB.setKV('shortcuts', sc);
    } else if (entry.kind === 'card') {
      const dc = await TRDashboardEditor.load();
      dc.customCards.push(entry.payload);
      await TRDB.setKV('dashboardConfig', dc);
    }
    await TRDB.del('recycle', binId);
    await TRActivity.log('Item Restored', `${entry.title} (${entry.kind})`, 'recycle', false);
    TRActivity.notify('Settings Restored — Item recovered.', 'success');
  }

  async function deletePermanent(binId) {
    const entry = await TRDB.get('recycle', binId);
    await TRDB.del('recycle', binId);
    await TRActivity.log('Permanently Deleted', entry?.title || binId, 'recycle', false);
    TRActivity.notify('Item permanently deleted.', 'info');
  }

  async function emptyBin() {
    await TRDB.clear('recycle');
    await TRActivity.log('Recycle Bin Emptied', 'All deleted items removed', 'recycle', false);
    TRActivity.notify('Recycle Bin emptied.', 'info');
  }

  function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

  async function renderView(container) {
    const items = await list();
    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Recycle Bin</h1>
          <p class="page-sub">Restore deleted files, folders, notes, cards, or shortcuts. Original HTML smartboards are protected.</p>
        </div>
        ${items.length ? `<button type="button" class="btn-pill btn-secondary" id="emptyBinBtn">Empty Recycle Bin</button>` : ''}
      </div>
      <div class="card-panel">
        <table class="data-table">
          <thead><tr><th>Item</th><th>Type</th><th>Deleted</th><th>Actions</th></tr></thead>
          <tbody>
            ${items.length ? items.map(it => `
              <tr>
                <td><strong>${escapeHtml(it.title)}</strong></td>
                <td><span class="pill-tag">${escapeHtml(it.kind)}</span></td>
                <td>${new Date(it.deletedAt).toLocaleString()}</td>
                <td class="btn-row">
                  <button type="button" class="btn-pill btn-tv" data-bin-restore="${it.id}" style="height:26px;padding:0 8px;font-size:11px">Restore</button>
                  <button type="button" class="btn-pill btn-secondary" data-bin-del="${it.id}" style="height:26px;padding:0 8px;font-size:11px">Delete Forever</button>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="4" class="empty-note">Recycle Bin is empty.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    container.querySelector('#emptyBinBtn')?.addEventListener('click', async () => {
      if (!confirm('Permanently delete ALL items in the Recycle Bin? This cannot be undone.')) return;
      await emptyBin();
      renderView(container);
    });
    container.querySelectorAll('[data-bin-restore]').forEach(b => b.onclick = async () => { await restore(b.dataset.binRestore); renderView(container); });
    container.querySelectorAll('[data-bin-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Permanently delete this item?')) return;
      await deletePermanent(b.dataset.binDel);
      renderView(container);
    });
  }

  return { moveToBin, list, restore, deletePermanent, emptyBin, renderView };
})();
