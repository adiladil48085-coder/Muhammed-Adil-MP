// Tech Rescue — File Upload & Download Manager (IndexedDB)
const TRFileManager = (() => {
  const MAX_SINGLE_BYTES = 25 * 1024 * 1024; // 25 MB safety guard for browser IndexedDB

  async function list() {
    const files = await TRDB.getAll('files');
    return files.sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
  }

  async function uploadFiles(fileList, folderId = '') {
    const folders = await TRFolderManager.list();
    const validFolders = new Set(folders.map(f => f.id));
    const targetFolder = validFolders.has(folderId) ? folderId : '';
    let added = 0;

    for (const file of Array.from(fileList || [])) {
      if (file.size > MAX_SINGLE_BYTES) {
        TRActivity.notify(`Skipped "${file.name}" (exceeds 25 MB browser limit).`, 'warn');
        continue;
      }
      const buffer = await file.arrayBuffer();
      const rec = {
        id: 'file_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        name: file.name,
        type: file.type || guessMime(file.name),
        size: file.size,
        folderId: targetFolder,
        uploadedAt: new Date().toISOString(),
        data: buffer
      };
      await TRDB.put('files', rec);
      await TRActivity.log('File Uploaded', `${file.name} (${formatSize(file.size)})`, 'files', false);
      added++;
    }
    if (added) TRActivity.notify(`Upload Completed — ${added} file(s) saved.`, 'success');
    return added;
  }

  function guessMime(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    const map = {
      pdf: 'application/pdf', html: 'text/html', htm: 'text/html', txt: 'text/plain',
      css: 'text/css', js: 'application/javascript', json: 'application/json',
      svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
      webp: 'image/webp', gif: 'image/gif', csv: 'text/csv', zip: 'application/zip'
    };
    return map[ext] || 'application/octet-stream';
  }

  function formatSize(bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
  }

  async function downloadFile(id) {
    const rec = await TRDB.get('files', id);
    if (!rec) return;
    const blob = new Blob([rec.data], { type: rec.type || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = rec.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    await TRActivity.log('File Downloaded', rec.name, 'files', false);
  }

  async function renameFile(id, newName) {
    const rec = await TRDB.get('files', id);
    if (!rec) return;
    rec.name = newName.trim();
    await TRDB.put('files', rec);
    TRActivity.notify('File renamed.', 'success');
  }

  async function moveFile(id, folderId) {
    const rec = await TRDB.get('files', id);
    if (!rec) return;
    rec.folderId = folderId;
    await TRDB.put('files', rec);
    TRActivity.notify('File moved.', 'success');
  }

  async function removeToBin(id) {
    const rec = await TRDB.get('files', id);
    if (!rec) return;
    await TRRecycleBin.moveToBin('file', rec.id, rec.name, rec);
    await TRDB.del('files', id);
    await TRActivity.log('File Deleted', `${rec.name} (moved to Recycle Bin)`, 'files', false);
    TRActivity.notify('File Deleted — Moved to Recycle Bin.', 'info');
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  async function openPreviewModal(id) {
    const rec = await TRDB.get('files', id);
    if (!rec) return;
    const ext = (rec.name.split('.').pop() || '').toLowerCase();
    const modal = document.getElementById('previewModal');
    const body = document.getElementById('previewBody');
    document.getElementById('previewTitle').textContent = rec.name;

    const blob = new Blob([rec.data], { type: rec.type || guessMime(rec.name) });
    const url = URL.createObjectURL(blob);

    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'ico', 'svg'].includes(ext)) {
      body.innerHTML = `<img src="${url}" alt="${escapeHtml(rec.name)}" style="max-width:100%;max-height:65vh;display:block;margin:0 auto;border-radius:8px" />`;
    } else if (ext === 'pdf') {
      body.innerHTML = `<iframe src="${url}" style="width:100%;height:65vh;border:none;border-radius:8px"></iframe>`;
    } else if (['txt', 'csv', 'json', 'xml', 'md', 'js', 'css', 'html', 'htm'].includes(ext)) {
      const text = new TextDecoder().decode(rec.data).slice(0, 200000);
      body.innerHTML = `<pre class="code-preview">${escapeHtml(text)}</pre>`;
    } else {
      body.innerHTML = `<div class="empty-note">Native browser preview is not supported for <strong>.${escapeHtml(ext)}</strong> files. Use the Download button to open it in your desktop application.</div>`;
    }

    modal.classList.add('open');
    document.getElementById('closePreviewBtn').onclick = () => {
      modal.classList.remove('open');
      setTimeout(() => URL.revokeObjectURL(url), 500);
    };
  }

  async function renderView(container) {
    const [files, folders] = await Promise.all([list(), TRFolderManager.list()]);
    const folderMap = new Map(folders.map(f => [f.id, f]));
    let query = '';

    const draw = () => {
      const q = query.toLowerCase();
      const filtered = q ? files.filter(f => f.name.toLowerCase().includes(q)) : files;

      container.innerHTML = `
        <div class="page-head">
          <div>
            <h1>File Manager</h1>
            <p class="page-sub">Upload, preview, organize, and download documents, diagrams, spreadsheets, and archives (IndexedDB).</p>
          </div>
          <div class="btn-row">
            <select id="uploadFolderSelect" class="speed-select">
              <option value="">Root / Unassigned</option>
              ${folders.map(f => `<option value="${f.id}">${escapeHtml(f.name)}</option>`).join('')}
            </select>
            <label class="btn-pill btn-tv" style="cursor:pointer">
              + Upload Files
              <input type="file" id="fmFileInput" multiple hidden />
            </label>
          </div>
        </div>

        <div class="dropzone" id="fmDropzone">
          Drag &amp; drop files here (PDF, DOC/DOCX, TXT, CSV, XLSX, PPTX, HTML, PNG/JPG/SVG, ZIP) or click Upload Files.
        </div>

        <div class="card-panel" style="margin-top:14px">
          <div class="toolbar-inline">
            <input type="text" id="fmSearch" placeholder="Search uploaded files..." value="${escapeHtml(query)}" />
          </div>
          <table class="data-table">
            <thead><tr><th>Name</th><th>Folder</th><th>Size</th><th>Uploaded</th><th>Actions</th></tr></thead>
            <tbody>
              ${filtered.length ? filtered.map(f => {
                const fld = folderMap.get(f.folderId);
                return `
                  <tr>
                    <td><strong>${escapeHtml(f.name)}</strong></td>
                    <td>${fld ? `<span class="pill-tag" style="border-color:${fld.color}">${escapeHtml(fld.name)}</span>` : '—'}</td>
                    <td>${formatSize(f.size)}</td>
                    <td>${new Date(f.uploadedAt).toLocaleDateString()}</td>
                    <td class="btn-row">
                      <button type="button" class="btn-pill btn-secondary" data-fm-open="${f.id}" style="height:26px;padding:0 8px;font-size:11px">Preview</button>
                      <button type="button" class="btn-pill btn-secondary" data-fm-dl="${f.id}" style="height:26px;padding:0 8px;font-size:11px">Download</button>
                      <button type="button" class="btn-pill btn-secondary" data-fm-ren="${f.id}" style="height:26px;padding:0 8px;font-size:11px">Rename</button>
                      <button type="button" class="btn-pill btn-secondary" data-fm-del="${f.id}" style="height:26px;padding:0 8px;font-size:11px">Delete</button>
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="5" class="empty-note">No uploaded files yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;

      const selFolder = () => container.querySelector('#uploadFolderSelect').value;
      container.querySelector('#fmFileInput').onchange = async (e) => {
        if (!e.target.files?.length) return;
        await uploadFiles(e.target.files, selFolder());
        renderView(container);
      };
      const dz = container.querySelector('#fmDropzone');
      dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = () => dz.classList.remove('dragover');
      dz.ondrop = async (e) => {
        e.preventDefault(); dz.classList.remove('dragover');
        if (!e.dataTransfer.files?.length) return;
        await uploadFiles(e.dataTransfer.files, selFolder());
        renderView(container);
      };
      container.querySelector('#fmSearch').oninput = (e) => { query = e.target.value; draw(); };
      container.querySelectorAll('[data-fm-open]').forEach(b => b.onclick = () => openPreviewModal(b.dataset.fmOpen));
      container.querySelectorAll('[data-fm-dl]').forEach(b => b.onclick = () => downloadFile(b.dataset.fmDl));
      container.querySelectorAll('[data-fm-ren]').forEach(b => b.onclick = async () => {
        const rec = files.find(x => x.id === b.dataset.fmRen);
        const next = prompt('Rename file:', rec?.name || '');
        if (next) { await renameFile(rec.id, next); renderView(container); }
      });
      container.querySelectorAll('[data-fm-del]').forEach(b => b.onclick = async () => {
        if (!confirm('Move this file to Recycle Bin?')) return;
        await removeToBin(b.dataset.fmDel);
        renderView(container);
      });
    };
    draw();
  }

  return { list, uploadFiles, downloadFile, renameFile, moveFile, removeToBin, formatSize, renderView };
})();
