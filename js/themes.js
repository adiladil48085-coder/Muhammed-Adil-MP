// Tech Rescue — Five-Theme Color System
const TRThemes = (() => {
  const THEMES = [
    {
      id: 'midnight-black',
      name: 'Midnight Black',
      type: 'Dark Theme',
      preview: { side: '#0e1117', main: '#07090d', accent: '#06b6d4', line: '#475569' }
    },
    {
      id: 'arctic-light',
      name: 'Arctic Light',
      type: 'Light Theme',
      preview: { side: '#ffffff', main: '#f4f6f9', accent: '#2563eb', line: '#94a3b8' }
    },
    {
      id: 'ocean-blue',
      name: 'Ocean Blue',
      type: 'Dark Theme',
      preview: { side: '#0a1b34', main: '#061325', accent: '#38bdf8', line: '#6089c4' }
    },
    {
      id: 'graphite-grey',
      name: 'Graphite Grey',
      type: 'Dark Theme',
      preview: { side: '#202329', main: '#181a1f', accent: '#2dd4bf', line: '#7c8594' }
    },
    {
      id: 'soft-sand',
      name: 'Soft Sand',
      type: 'Light Theme',
      preview: { side: '#ede6d9', main: '#f6f1e9', accent: '#d97706', line: '#827360' }
    }
  ];

  function apply(themeId) {
    const valid = THEMES.some(t => t.id === themeId) ? themeId : THEMES[0].id;
    document.documentElement.setAttribute('data-theme', valid);
    TRStorage.set('theme', valid);
    document.querySelectorAll('.theme-card').forEach(card => {
      card.classList.toggle('active', card.dataset.themeId === valid);
    });
    return valid;
  }

  function init() {
    const saved = TRStorage.get('theme', 'midnight-black');
    apply(saved);
  }

  function renderSelector(container) {
    if (!container) return;
    const current = TRStorage.get('theme', 'midnight-black');
    container.innerHTML = THEMES.map(t => `
      <button type="button" class="theme-card ${t.id === current ? 'active' : ''}" data-theme-id="${t.id}">
        <span class="theme-active-badge">Active</span>
        <div class="theme-preview">
          <div class="theme-prev-side" style="background:${t.preview.side}"></div>
          <div class="theme-prev-main" style="background:${t.preview.main}">
            <div class="theme-prev-bar" style="background:${t.preview.accent}"></div>
            <div class="theme-prev-line" style="background:${t.preview.line}"></div>
            <div class="theme-prev-line" style="background:${t.preview.line};width:70%"></div>
          </div>
        </div>
        <div class="theme-name">${t.name}</div>
        <div class="theme-type">${t.type}</div>
      </button>
    `).join('');

    container.querySelectorAll('.theme-card').forEach(btn => {
      btn.addEventListener('click', () => apply(btn.dataset.themeId));
    });
  }

  return { THEMES, apply, init, renderSelector };
})();
