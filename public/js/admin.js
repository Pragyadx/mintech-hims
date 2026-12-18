// public/js/admin.js — Arvion Admin module & cross-department event bridge
(() => {
  const listeners = new Map();

  const ArvionBus = {
    on(eventName, handler) {
      if (!listeners.has(eventName)) listeners.set(eventName, new Set());
      listeners.get(eventName).add(handler);
      return () => this.off(eventName, handler);
    },
    off(eventName, handler) {
      listeners.get(eventName)?.delete(handler);
    },
    emit(eventName, detail = {}) {
      document.dispatchEvent(new CustomEvent(eventName, { detail }));
      listeners.get(eventName)?.forEach((fn) => {
        try {
          fn(detail);
        } catch (err) {
          console.error(`[ArvionBus] ${eventName} listener failed:`, err);
        }
      });
    }
  };

  window.ArvionBus = ArvionBus;

  const ADMIN_STATE = {
    activeTab: 'dashboard',
    lastSyncAt: null
  };

  function ensureMount(id) {
    return document.getElementById(id);
  }

  function renderAdminDashboard(payload = {}) {
    const mount = ensureMount('hospital-admin-dashboard-view');
    if (!mount) return;
    ADMIN_STATE.lastSyncAt = new Date().toISOString();
    ArvionBus.emit('arvion:admin-sync', { view: 'dashboard', ...payload });
  }

  function renderAdminIpdSection(payload = {}) {
    const mount = ensureMount('tab-ipd') || ensureMount('tab-doc-ipd');
    if (!mount) return;
    ArvionBus.emit('arvion:ipd-updated', { at: Date.now(), ...payload });
  }

  function renderAdminBedsSection(payload = {}) {
    const mount = ensureMount('tab-sa-operations') || ensureMount('tab-ipd');
    if (!mount) return;
    ArvionBus.emit('arvion:bed-changed', { at: Date.now(), ...payload });
  }

  function notifyTariffChange(payload = {}) {
    ArvionBus.emit('arvion:tariff-changed', { at: Date.now(), ...payload });
  }

  // Subscribe other modules cleanly without direct Admin DOM coupling:
  // ArvionBus.on('arvion:ipd-updated', () => window.refreshBillingIpd?.());
  // ArvionBus.on('arvion:tariff-changed', () => window.refreshPharmacyRates?.());

  window.ArvionAdmin = {
    state: ADMIN_STATE,
    renderAdminDashboard,
    renderAdminIpdSection,
    renderAdminBedsSection,
    notifyTariffChange
  };
})();
