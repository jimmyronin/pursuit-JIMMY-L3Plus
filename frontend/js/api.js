/* ChefOps API client — talks to the Express backend.
   Served by the backend (port 3001) it uses same-origin; opened elsewhere
   (VS Code Live Server, file://) it targets http://localhost:3001. */
const Api = {
  base: location.port === '3001' ? '' : 'http://localhost:3001',
  online: false,
  aiReady: false,
  _timer: null,

  async init() {
    try {
      const r = await fetch(this.base + '/api/health');
      const d = await r.json();
      this.online = r.ok;
      this.aiReady = !!d.ai;
    } catch (_) {
      this.online = false;
      this.aiReady = false;
    }
  },

  async generate(prompt, system = '') {
    const r = await fetch(this.base + '/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, system }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `Server error ${r.status}`);
    return d.text || '';
  },

  async pullState() {
    try {
      const r = await fetch(this.base + '/api/state');
      return r.ok ? await r.json() : null;
    } catch (_) { return null; }
  },

  // Debounced so rapid edits produce a single write
  pushState(state) {
    if (!this.online) return;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      fetch(this.base + '/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      }).catch(() => {});
    }, 400);
  },
};
