const STORAGE_KEY = 'theme_park_tycoon_mp_controls_v1';

export class ControlsEditor {
  constructor() {
    this.editing = false;
    this.layout = this.load();
  }

  defaults() {
    return {
      joystick: { x: null, y: null, size: 100, opacity: 100, hidden: false },
      run: { x: null, y: null, size: 100, opacity: 100, hidden: false },
      jump: { x: null, y: null, size: 100, opacity: 100, hidden: false },
      interact: { x: null, y: null, size: 100, opacity: 100, hidden: false },
      shop: { x: null, y: null, size: 100, opacity: 100, hidden: false }
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...this.defaults(), ...JSON.parse(raw) } : this.defaults();
    } catch { return this.defaults(); }
  }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.layout)); } catch {}
  }

  reset() {
    this.layout = this.defaults();
    this.save();
    this.apply();
  }

  apply() {
    document.querySelectorAll('[data-ctrl]').forEach((el) => {
      const c = this.layout[el.dataset.ctrl];
      if (!c) return;
      el.style.transform = `scale(${(c.size || 100) / 100})`;
      el.style.opacity = String((c.opacity || 100) / 100);
      el.classList.toggle('hidden', !!c.hidden && !this.editing);
      if (c.x !== null && c.y !== null) {
        el.style.position = 'fixed';
        el.style.left = `${Math.max(4, Math.min(window.innerWidth - 52, c.x))}px`;
        el.style.top = `${Math.max(56, Math.min(window.innerHeight - 52, c.y))}px`;
        el.style.right = 'auto';
        el.style.bottom = 'auto';
      }
    });
  }
}
