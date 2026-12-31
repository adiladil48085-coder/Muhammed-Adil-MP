// Tech Rescue — Recent Activity & Toast Notification System
const TRActivity = (() => {
  const MAX_ITEMS = 120;

  function notify(message, type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  async function log(action, detail = '', category = 'system', isPrivate = false) {
    const item = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      action,
      detail,
      category,
      isPrivate,
      timestamp: new Date().toISOString()
    };
    try {
      await TRDB.put('activity', item);
      const all = await TRDB.getAll('activity');
      if (all.length > MAX_ITEMS) {
        all.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
        const extra = all.slice(0, all.length - MAX_ITEMS);
        for (const e of extra) await TRDB.del('activity', e.id);
      }
    } catch (_) {}
    return item;
  }

  async function list() {
    const all = await TRDB.getAll('activity');
    return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  async function clearAll() {
    await TRDB.clear('activity');
    notify('Activity log cleared.', 'info');
  }

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  }

  async function renderView(container) {
    const items = await list();
    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Recent Activity</h1>
          <p class="page-sub">Audit trail of local edits, uploads, folder changes, notes, and theme switches.</p>
        </div>
        <button type="button" class="btn-pill btn-secondary" id="clearActivityBtn">Clear Log</button>
      </div>
      <div class="card-panel">
        ${items.length ? `<div class="activity-list">${items.map(i => `
          <div class="activity-row">
            <span class="activity-dot"></span>
            <div class="activity-main">
              <div class="activity-action">${escapeHtml(i.action)} ${i.isPrivate ? '<span class="pill-tag">Local Only</span>' : ''}</div>
              <div class="activity-detail">${escapeHtml(i.detail || '')}</div>
            </div>
            <div class="activity-time">${formatTime(i.timestamp)}</div>
          </div>
        `).join('')}</div>` : `<div class="empty-note">No recorded activity yet.</div>`}
      </div>
    `;
    container.querySelector('#clearActivityBtn')?.addEventListener('click', async () => {
      if (confirm('Clear all recent activity entries?')) {
        await clearAll();
        renderView(container);
      }
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  return { notify, log, list, clearAll, renderView };
})();
