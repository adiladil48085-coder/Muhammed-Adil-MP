// Tech Rescue — Storage Manager
const TRStorageManager = (() => {
  async function getStats() {
    const [files, folders, notes, recycle, activity] = await Promise.all([
      TRDB.getAll('files'),
      TRDB.getAll('folders'),
      TRDB.getAll('notes'),
      TRDB.getAll('recycle'),
      TRDB.getAll('activity')
    ]);
    const filesBytes = files.reduce((acc, f) => acc + (f.size || (f.data?.byteLength || 0)), 0);
    let estimate = null;
    if (navigator.storage?.estimate) {
      try { estimate = await navigator.storage.estimate(); } catch (_) {}
    }
    return {
      filesCount: files.length,
      filesBytes,
      foldersCount: folders.length,
      notesCount: notes.length,
      recycleCount: recycle.length,
      activityCount: activity.length,
      quotaBytes: estimate?.quota || null,
      usageBytes: estimate?.usage || null
    };
  }

  async function renderView(container) {
    const s = await getStats();
    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Storage Manager</h1>
          <p class="page-sub">Inspect IndexedDB storage usage across uploaded files, notes, folders, and Recycle Bin.</p>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value">${TRFileManager.formatSize(s.filesBytes)}</div><div class="stat-label">Uploaded Files Size</div></div>
        <div class="stat-card"><div class="stat-value">${s.filesCount}</div><div class="stat-label">Uploaded Files</div></div>
        <div class="stat-card"><div class="stat-value">${s.foldersCount}</div><div class="stat-label">Custom Folders</div></div>
        <div class="stat-card"><div class="stat-value">${s.notesCount}</div><div class="stat-label">Personal Notes</div></div>
        <div class="stat-card"><div class="stat-value">${s.recycleCount}</div><div class="stat-label">Recycle Bin Items</div></div>
        <div class="stat-card"><div class="stat-value">${s.quotaBytes ? TRFileManager.formatSize(s.quotaBytes) : 'Browser Managed'}</div><div class="stat-label">Storage Quota</div></div>
      </div>
    `;
  }

  return { getStats, renderView };
})();
