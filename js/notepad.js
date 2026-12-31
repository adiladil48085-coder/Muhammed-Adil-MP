// Tech Rescue — Personal Technical Notepad
const TRNotepad = (() => {
  let activeNoteId = null;

  async function list() {
    const notes = await TRDB.getAll('notes');
    return notes.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
  }

  async function createNote(title = 'Untitled Lesson Note', category = 'General') {
    const now = new Date().toISOString();
    const note = {
      id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title,
      category,
      content: '<p>Write technical notes, voltage references, or troubleshooting steps...</p>',
      pinned: false,
      favorite: false,
      createdAt: now,
      updatedAt: now
    };
    await TRDB.put('notes', note);
    await TRActivity.log('Note Created', title, 'notes', true);
    activeNoteId = note.id;
    return note;
  }

  async function saveNote(note) {
    note.updatedAt = new Date().toISOString();
    await TRDB.put('notes', note);
    TRActivity.notify('Changes Saved — Note persisted locally.', 'success');
  }

  async function removeToBin(id) {
    const note = await TRDB.get('notes', id);
    if (!note) return;
    await TRRecycleBin.moveToBin('note', note.id, note.title, note);
    await TRDB.del('notes', id);
    await TRActivity.log('Note Deleted', `${note.title} (moved to Recycle Bin)`, 'notes', true);
    if (activeNoteId === id) activeNoteId = null;
  }

  function exportText(note) {
    const tmp = document.createElement('div');
    tmp.innerHTML = note.content || '';
    const txt = `${note.title}\nCategory: ${note.category}\nUpdated: ${note.updatedAt}\n\n${tmp.innerText}`;
    downloadBlob(txt, `${sanitizeName(note.title)}.txt`, 'text/plain;charset=utf-8');
  }

  function exportHtml(note) {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(note.title)}</title></head><body><h1>${escapeHtml(note.title)}</h1>${note.content || ''}</body></html>`;
    downloadBlob(html, `${sanitizeName(note.title)}.html`, 'text/html;charset=utf-8');
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function sanitizeName(n) { return (n || 'note').replace(/[^a-z0-9_-]+/gi, '_'); }
  function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

  async function renderView(container) {
    const [notes, folders] = await Promise.all([list(), TRFolderManager.list()]);
    if (!activeNoteId && notes.length) activeNoteId = notes[0].id;
    let active = notes.find(n => n.id === activeNoteId) || null;

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Personal Notepad</h1>
          <p class="page-sub">Local-only teaching notes stored in IndexedDB. Export as TXT or HTML anytime.</p>
        </div>
        <button type="button" class="btn-pill btn-tv" id="newNoteBtn">+ New Note</button>
      </div>

      <div class="notepad-shell">
        <div class="notepad-list card-panel">
          <input type="text" id="noteFilter" placeholder="Filter notes..." style="margin-bottom:10px" />
          <div id="noteListItems">
            ${notes.length ? notes.map(n => `
              <button type="button" class="note-row ${n.id === active?.id ? 'active' : ''}" data-note-id="${n.id}">
                <div class="note-row-title">${n.pinned ? '📌 ' : ''}${escapeHtml(n.title)}</div>
                <div class="note-row-meta">${escapeHtml(n.category || 'General')} &bull; ${new Date(n.updatedAt).toLocaleDateString()}</div>
              </button>
            `).join('') : `<div class="empty-note">No notes yet.</div>`}
          </div>
        </div>

        <div class="notepad-editor card-panel">
          ${active ? `
            <div class="form-grid" style="margin-bottom:10px">
              <div class="form-field">
                <label>Note Title</label>
                <input type="text" id="noteTitleInput" value="${escapeHtml(active.title)}" />
              </div>
              <div class="form-field">
                <label>Category / Folder</label>
                <input type="text" id="noteCatInput" list="noteFolderDatalist" value="${escapeHtml(active.category || 'General')}" />
                <datalist id="noteFolderDatalist">
                  <option value="Charging Section"></option>
                  <option value="Power Section"></option>
                  <option value="Network Section"></option>
                  ${folders.map(f => `<option value="${escapeHtml(f.name)}"></option>`).join('')}
                </datalist>
              </div>
            </div>
            <div class="rte-toolbar">
              <button type="button" data-cmd="bold"><b>B</b></button>
              <button type="button" data-cmd="italic"><i>I</i></button>
              <button type="button" data-cmd="formatBlock" data-val="H2">H2</button>
              <button type="button" data-cmd="insertUnorderedList">&bull; List</button>
              <button type="button" data-cmd="insertOrderedList">1. List</button>
              <button type="button" id="notePinBtn">${active.pinned ? 'Unpin' : 'Pin'}</button>
              <button type="button" id="noteSaveBtn" class="active">Save</button>
              <button type="button" id="noteExpTxt">Export TXT</button>
              <button type="button" id="noteExpHtml">Export HTML</button>
              <button type="button" id="noteDelBtn">Delete</button>
            </div>
            <div id="noteEditor" class="rte-area" contenteditable="true">${active.content || ''}</div>
          ` : `<div class="empty-note">Click "+ New Note" to create your first technical note.</div>`}
        </div>
      </div>
    `;

    container.querySelector('#newNoteBtn').onclick = async () => {
      const created = await createNote();
      activeNoteId = created.id;
      renderView(container);
    };

    container.querySelectorAll('[data-note-id]').forEach(btn => {
      btn.onclick = () => { activeNoteId = btn.dataset.noteId; renderView(container); };
    });

    if (active) {
      container.querySelectorAll('.rte-toolbar [data-cmd]').forEach(btn => {
        btn.onclick = () => {
          document.execCommand(btn.dataset.cmd, false, btn.dataset.val || null);
          container.querySelector('#noteEditor')?.focus();
        };
      });
      const syncAndSave = async () => {
        active.title = container.querySelector('#noteTitleInput').value.trim() || 'Untitled Note';
        active.category = container.querySelector('#noteCatInput').value.trim() || 'General';
        active.content = container.querySelector('#noteEditor').innerHTML;
        await saveNote(active);
      };
      container.querySelector('#noteSaveBtn').onclick = async () => { await syncAndSave(); renderView(container); };
      container.querySelector('#notePinBtn').onclick = async () => { active.pinned = !active.pinned; await syncAndSave(); renderView(container); };
      container.querySelector('#noteExpTxt').onclick = () => exportText(active);
      container.querySelector('#noteExpHtml').onclick = () => exportHtml(active);
      container.querySelector('#noteDelBtn').onclick = async () => {
        if (!confirm('Move this note to Recycle Bin?')) return;
        await removeToBin(active.id);
        renderView(container);
      };
    }
  }

  return { list, createNote, saveNote, removeToBin, renderView };
})();
