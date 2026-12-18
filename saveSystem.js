const KEY = 'theme_park_tycoon_mp_save_v1';

export class SaveSystem {
  save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
  }
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  exportJSON(data) {
    return JSON.stringify(data, null, 2);
  }
}
