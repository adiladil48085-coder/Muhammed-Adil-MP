// Tech Rescue — Advanced Folder Management
const TRFolderManager = (() => {
  async function list() {
    const folders = await TRDB.getAll('folders');
    return folders.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }

  async function create(name, color = '#06B6D4', description = '', parentId = null) {
    const folder = {
      id: 'fld_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name: name.trim(),
      color,
      description: description.trim(),
      parentId,
      createdAt: new Date().toISOString()
    };
    await TRDB.put('folders', folder);
    await TRActivity.log('Folder Created', folder.name, 'folders', false);
    TRActivity.notify('Folder Created.', 'success');
    return folder;
  }

  async function rename(id, newName) {
    const f = await TRDB.get('folders', id);
    if (!f) return;
    const old = f.name;
    f.name = newName.trim();
    await TRDB.put('folders', f);
    await TRActivity.log('Folder Renamed', `${old} → ${f.name}`, 'folders', false);
    TRActivity.notify('Changes Saved — Folder renamed.', 'success');
  }

  async function updateMeta(id, patch) {
    const f = await TRDB.get('folders', id);
    if (!f) return;
    Object.assign(f, patch);
    await TRDB.put('folders', f);
    await TRActivity.log('Folder Updated', f.name, 'folders', false);
  }

  async function removeToBin(id) {
    const f = await TRDB.get('folders', id);
    if (!f) return;
    await TRRecycleBin.moveToBin('folder', f.id, f.name, f);
    await TRDB.del('folders', id);
    await TRActivity.log('Folder Deleted', `${f.name} (moved to Recycle Bin)`, 'folders', false);
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  async function renderView(container) {
    const folders = await list();
    const files = await TRFileManager.list();

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Folder Manager</h1>
          <p class="page-sub">Create custom folders with independent colors. Stored locally in IndexedDB; export via Backup / GitHub ZIP.</p>
        </div>
      </div>

      <div class="card-panel form-grid" style="margin-bottom:16px">
        <div class="form-field">
          <label>New Folder Name</label>
          <input type="text" id="fldName" placeholder="e.g. Charging Section / Lab 2" />
        </div>
        <div class="form-field">
          <label>Folder Color (Independent of Theme)</label>
          <input type="color" id="fldColor" value="#06B6D4" style="height:36px;width:100%" />
        </div>
        <div class="form-field full">
          <label>Description</label>
          <input type="text" id="fldDesc" placeholder="Optional description..." />
        </div>
        <div class="form-field full">
          <button type="button" class="btn-pill btn-tv" id="fldCreateBtn">+ Create Folder</button>
        </div>
      </div>

      <div class="category-grid">
        ${folders.length ? folders.map(f => {
          const count = files.filter(x => x.folderId === f.id).length;
          return `
            <div class="cat-card" style="--cat-color:${f.color || '#06B6D4'}">
              <div class="cat-card-top">
                <div class="cat-card-icon">📁</div>
                <div>
                  <div class="cat-card-title">${escapeHtml(f.name)}</div>
                  <div class="cat-card-count">${count} uploaded file${count === 1 ? '' : 's'}</div>
                </div>
              </div>
              <div class="cat-card-desc">${escapeHtml(f.description || 'Custom training folder')}</div>
              <div class="btn-row" style="margin-top:auto">
                <input type="color" value="${f.color || '#06B6D4'}" data-fld-color="${f.id}" title="Change folder color" style="width:32px;height:28px" />
                <button type="button" class="btn-pill btn-secondary" data-fld-rename="${f.id}" style="height:28px;font-size:11.5px">Rename</button>
                <button type="button" class="btn-pill btn-secondary" data-fld-del="${f.id}" style="height:28px;font-size:11.5px">Delete</button>
              </div>
            </div>
          `;
        }).join('') : `<div class="empty-note">No custom folders created yet. Original materials remain protected in the sidebar.</div>`}
      </div>
    `;

    container.querySelector('#fldCreateBtn').onclick = async () => {
      const name = container.querySelector('#fldName').value.trim();
      if (!name) return TRActivity.notify('Enter a folder name.', 'warn');
      await create(name, container.querySelector('#fldColor').value, container.querySelector('#fldDesc').value);
      renderView(container);
    };

    container.querySelectorAll('[data-fld-color]').forEach(inp => {
      inp.onchange = async () => {
        await updateMeta(inp.dataset.fldColor, { color: inp.value });
        TRActivity.notify('Folder color updated.', 'success');
        renderView(container);
      };
    });

    container.querySelectorAll('[data-fld-rename]').forEach(btn => {
      btn.onclick = async () => {
        const f = folders.find(x => x.id === btn.dataset.fldRename);
        if (!f) return;
        const next = prompt('Rename folder:', f.name);
        if (!next) return;
        await rename(f.id, next);
        renderView(container);
      };
    });

    container.querySelectorAll('[data-fld-del]').forEach(btn => {
      btn.onclick = async () => {
        if (!confirm('Move this folder to Recycle Bin?')) return;
        await removeToBin(btn.dataset.fldDel);
        renderView(container);
      };
    });
  }

  return { list, create, rename, updateMeta, removeToBin, renderView };
})();
