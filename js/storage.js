// Tech Rescue — LocalStorage State Manager
const TRStorage = (() => {
  const PREFIX = 'tech_rescue_v1_';
  const DEFAULTS = {
    theme: 'midnight-black',
    sidebarCollapsed: false,
    favorites: [],
    recent: [],
    categoryColors: {},
    lastLessonId: null,
    expandedCategories: []
  };

  function get(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) return fallback !== undefined ? fallback : DEFAULTS[key];
      return JSON.parse(raw);
    } catch {
      return fallback !== undefined ? fallback : DEFAULTS[key];
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Ignore quota or privacy mode errors
    }
  }

  function toggleFavorite(fileId) {
    const favs = get('favorites', []);
    const idx = favs.indexOf(fileId);
    if (idx === -1) {
      favs.unshift(fileId);
    } else {
      favs.splice(idx, 1);
    }
    set('favorites', favs);
    return idx === -1;
  }

  function isFavorite(fileId) {
    return get('favorites', []).includes(fileId);
  }

  function pushRecent(fileId) {
    let recent = get('recent', []);
    recent = [fileId, ...recent.filter(id => id !== fileId)].slice(0, 12);
    set('recent', recent);
  }

  function getCategoryColor(catId, defaultColor) {
    const overrides = get('categoryColors', {});
    return overrides[catId] || defaultColor;
  }

  function setCategoryColor(catId, color) {
    const overrides = get('categoryColors', {});
    overrides[catId] = color;
    set('categoryColors', overrides);
  }

  function resetCategoryColors() {
    set('categoryColors', {});
  }

  return {
    get, set,
    toggleFavorite, isFavorite,
    pushRecent,
    getCategoryColor, setCategoryColor, resetCategoryColors
  };
})();
