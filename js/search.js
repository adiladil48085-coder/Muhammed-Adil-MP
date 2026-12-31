// Tech Rescue — Global Search Engine
const TRSearch = (() => {
  let selectedIndex = -1;
  let currentMatches = [];
  let onSelectFile = null;
  let getAllFiles = null;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function highlight(text, query) {
    if (!query) return escapeHtml(text);
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return escapeHtml(text).replace(new RegExp(`(${safeQuery})`, 'ig'), '<mark>$1</mark>');
  }

  function init(filesProvider, selectHandler) {
    getAllFiles = filesProvider;
    onSelectFile = selectHandler;

    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    const clearBtn = document.getElementById('searchClearBtn');
    const closeBtn = document.getElementById('searchCloseBtn');

    if (input) {
      input.addEventListener('input', () => renderResults(input.value.trim()));
      input.addEventListener('keydown', handleKeydown);
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        renderResults('');
        input.focus();
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', close);
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) close();
      });
    }
  }

  function open() {
    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    if (!modal) return;
    modal.classList.add('open');
    if (input) {
      input.focus();
      input.select();
      renderResults(input.value.trim());
    }
  }

  function close() {
    const modal = document.getElementById('searchModal');
    if (modal) modal.classList.remove('open');
  }

  function renderResults(query) {
    const container = document.getElementById('searchResults');
    if (!container || !getAllFiles) return;
    const all = getAllFiles();
    const q = query.toLowerCase();

    currentMatches = q
      ? all.filter(item =>
          item.title.toLowerCase().includes(q) ||
          item.categoryTitle.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
        )
      : all;

    selectedIndex = currentMatches.length ? 0 : -1;

    if (!currentMatches.length) {
      container.innerHTML = `<div class="empty-note" style="margin:8px">No lessons found matching "<strong>${escapeHtml(query)}</strong>".</div>`;
      return;
    }

    container.innerHTML = currentMatches.map((item, idx) => `
      <button type="button" class="search-result-item ${idx === 0 ? 'selected' : ''}" data-idx="${idx}" style="--cat-color:${item.categoryColor}">
        <span class="search-result-meta">${highlight(item.categoryTitle, query)}</span>
        <span class="search-result-title">${highlight(item.title, query)}</span>
        ${item.description ? `<span class="search-result-desc">${highlight(item.description, query)}</span>` : ''}
      </button>
    `).join('');

    container.querySelectorAll('.search-result-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        const item = currentMatches[idx];
        if (item && onSelectFile) {
          onSelectFile(item.id);
          close();
        }
      });
    });
  }

  function handleKeydown(e) {
    const container = document.getElementById('searchResults');
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (!currentMatches.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = (selectedIndex + 1) % currentMatches.length;
      updateSelection(container);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = (selectedIndex - 1 + currentMatches.length) % currentMatches.length;
      updateSelection(container);
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      const item = currentMatches[selectedIndex];
      if (item && onSelectFile) {
        onSelectFile(item.id);
        close();
      }
    }
  }

  function updateSelection(container) {
    if (!container) return;
    container.querySelectorAll('.search-result-item').forEach((el, idx) => {
      el.classList.toggle('selected', idx === selectedIndex);
      if (idx === selectedIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  return { init, open, close };
})();
