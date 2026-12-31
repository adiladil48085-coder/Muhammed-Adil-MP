// Tech Rescue — Keyboard Shortcut Manager
const TRShortcuts = (() => {
  const DEFAULTS = [
    { id: 'search', label: 'Open Global Search', combo: 'Ctrl+K', enabled: true, builtIn: true },
    { id: 'home', label: 'Dashboard Home', combo: 'Ctrl+H', enabled: true, builtIn: true },
    { id: 'sidebar', label: 'Collapse / Expand Sidebar', combo: 'Ctrl+B', enabled: true, builtIn: true },
    { id: 'reload', label: 'Reload Current Lesson', combo: 'Ctrl+R', enabled: true, builtIn: true },
    { id: 'prev', label: 'Previous Page', combo: 'Alt+ArrowLeft', enabled: true, builtIn: true },
    { id: 'next', label: 'Next Page', combo: 'Alt+ArrowRight', enabled: true, builtIn: true },
    { id: 'exit-tv', label: 'Exit Presentation Mode', combo: 'Escape', enabled: true, builtIn: true }
  ];

  let items = null;

  async function load() {
    const saved = await TRDB.getKV('shortcuts', null);
    items = Array.isArray(saved) && saved.length ? saved : DEFAULTS.map(d => ({ ...d }));
    return items;
  }

  async function saveAll(list) {
    items = list;
    await TRDB.setKV('shortcuts', items);
    await TRActivity.log('Shortcuts Updated', `${items.length} shortcuts saved`, 'shortcuts', false);
  }

  function normalizeCombo(e) {
    const parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    const key = e.key === ' ' ? 'Space' : (e.key.length === 1 ? e.key.toUpperCase() : e.key);
    if (!['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) parts.push(key);
    return parts.join('+');
  }

  function findConflict(combo, ignoreId = null) {
    const target = combo.toLowerCase();
    return (items || []).find(s => s.enabled && s.id !== ignoreId && s.combo.toLowerCase() === target) || null;
  }

  function matchEvent(e, actionId) {
    if (!items) return false;
    const sc = items.find(s => s.id === actionId);
    if (!sc || !sc.enabled) return false;
    return normalizeCombo(e).toLowerCase() === sc.combo.toLowerCase();
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  async function renderView(container) {
    const list = await load();
    let filter = '';

    const draw = () => {
      const q = filter.toLowerCase();
      const filtered = q ? list.filter(s => s.label.toLowerCase().includes(q) || s.combo.toLowerCase().includes(q)) : list;

      container.innerHTML = `
        <div class="page-head">
          <div>
            <h1>Keyboard Shortcuts</h1>
            <p class="page-sub">Customize, add, or disable shortcuts with conflict detection. Never overrides keys inside the iframe.</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn-pill btn-tv" id="scAddBtn">+ Add Shortcut</button>
            <button type="button" class="btn-pill btn-secondary" id="scResetBtn">Restore Defaults</button>
          </div>
        </div>

        <div class="card-panel">
          <div class="toolbar-inline">
            <input type="text" id="scSearch" placeholder="Search shortcuts..." value="${escapeHtml(filter)}" />
          </div>
          <table class="data-table">
            <thead><tr><th>Action</th><th>Combination</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${filtered.map(s => `
                <tr>
                  <td><strong>${escapeHtml(s.label)}</strong></td>
                  <td><span class="kbd-key">${escapeHtml(s.combo)}</span></td>
                  <td><input type="checkbox" data-sc-toggle="${s.id}" ${s.enabled ? 'checked' : ''} /></td>
                  <td>
                    <button type="button" class="btn-pill btn-secondary" data-sc-edit="${s.id}" style="height:26px;padding:0 8px;font-size:11px">Rebind</button>
                    ${!s.builtIn ? `<button type="button" class="btn-pill btn-secondary" data-sc-del="${s.id}" style="height:26px;padding:0 8px;font-size:11px">Delete</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelector('#scSearch').oninput = (e) => { filter = e.target.value; draw(); };
      container.querySelector('#scResetBtn').onclick = async () => {
        if (!confirm('Restore default keyboard shortcuts?')) return;
        await saveAll(DEFAULTS.map(d => ({ ...d })));
        TRActivity.notify('Settings Restored — Default shortcuts.', 'info');
        draw();
      };
      container.querySelector('#scAddBtn').onclick = async () => {
        const label = prompt('Shortcut action name:');
        if (!label) return;
        const combo = prompt('Key combination (e.g. Ctrl+Shift+S):', 'Ctrl+Shift+S');
        if (!combo) return;
        const conflict = findConflict(combo);
        if (conflict && !confirm(`Conflict Warning: "${combo}" is already assigned to "${conflict.label}". Assign anyway?`)) return;
        list.push({ id: 'custom_' + Date.now(), label, combo, enabled: true, builtIn: false });
        await saveAll(list);
        TRActivity.notify('Shortcut added.', 'success');
        draw();
      };
      container.querySelectorAll('[data-sc-toggle]').forEach(chk => {
        chk.onchange = async () => {
          const item = list.find(x => x.id === chk.dataset.scToggle);
          if (item) { item.enabled = chk.checked; await saveAll(list); }
        };
      });
      container.querySelectorAll('[data-sc-edit]').forEach(btn => {
        btn.onclick = async () => {
          const item = list.find(x => x.id === btn.dataset.scEdit);
          if (!item) return;
          const next = prompt(`New combination for "${item.label}":`, item.combo);
          if (!next) return;
          const conflict = findConflict(next, item.id);
          if (conflict && !confirm(`Conflict Warning: "${next}" is already used by "${conflict.label}". Continue?`)) return;
          item.combo = next.trim();
          await saveAll(list);
          TRActivity.notify('Shortcut updated.', 'success');
          draw();
        };
      });
      container.querySelectorAll('[data-sc-del]').forEach(btn => {
        btn.onclick = async () => {
          const idx = list.findIndex(x => x.id === btn.dataset.scDel);
          if (idx === -1) return;
          const removed = list[idx];
          await TRRecycleBin.moveToBin('shortcut', removed.id, removed.label, removed);
          list.splice(idx, 1);
          await saveAll(list);
          draw();
        };
      });
    };
    draw();
  }

  return { DEFAULTS, load, normalizeCombo, findConflict, matchEvent, renderView };
})();
