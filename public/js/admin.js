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
  const ADMIN_DASHBOARD_HTML = `
  <div id="hospital-admin-dashboard-view">    
      <!-- Top 4 Clean Metric Cards -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; margin-bottom: 24px;">
        
        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px; color: #64748b; font-weight: 700; text-transform: uppercase;">Today's OPD Queue</span>
            <i class="fa-solid fa-stethoscope" style="color: #0f766e; font-size: 18px;"></i>
          </div>
          <div id="dash-opd-count" style="font-size: 30px; font-weight: 800; color: #0f766e; margin-top: 10px;">0</div>
          <div style="font-size: 12px; color: #10b981; margin-top: 4px; font-weight: 500;">Registered outpatients</div>
        </div>

        <div onclick="openBedManagementFromDashboard()" style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); cursor: pointer; transition: transform 0.15s, box-shadow 0.15s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 16px rgba(0,0,0,0.06)'" onmouseout="this.style.transform='none'; this.style.boxShadow='none'">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b;">Active Inpatients (IPD)</span>
                <i class="fa-solid fa-bed" style="color: #0284c7; font-size: 18px;"></i>
              </div>
              <div id="dash-kpi-ipd" style="font-size: 26px; font-weight: 800; color: #1e40af; margin-top: 10px;">0</div>
              <div style="font-size: 11px; color: #0f766e; font-weight: 600; margin-top: 4px;">
                <i class="fa-solid fa-arrow-right"></i> View Bed Matrix
              </div>
            </div>

        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px; color: #64748b; font-weight: 700; text-transform: uppercase;">Today's Collections</span>
            <i class="fa-solid fa-indian-rupee-sign" style="color: #15803d; font-size: 18px;"></i>
          </div>
          <div id="dash-revenue-count" style="font-size: 30px; font-weight: 800; color: #15803d; margin-top: 10px;">₹ 0</div>
          <div style="font-size: 12px; color: #15803d; margin-top: 4px; font-weight: 500;">Cashier receipts</div>
        </div>

        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 12px; color: #64748b; font-weight: 700; text-transform: uppercase;">Pending Lab Orders</span>
            <i class="fa-solid fa-flask-vial" style="color: #b45309; font-size: 18px;"></i>
          </div>
          <div id="dash-lab-count" style="font-size: 30px; font-weight: 800; color: #b45309; margin-top: 10px;">0</div>
          <div style="font-size: 12px; color: #b45309; margin-top: 4px; font-weight: 500;">Awaiting results</div>
        </div>

      </div>

      <!-- Lower Grid: Left (Operational Shortcuts) + Right (Logged-in User Profile) -->
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px; align-items: start;">
        
        <!-- Left: Operational Shortcuts -->
        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 22px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
          <h3 style="margin: 0 0 6px 0; font-size: 15px; color: #0f172a; font-weight: 700;">Operational Shortcuts</h3>
          <p style="margin: 0 0 18px 0; font-size: 13px; color: #64748b;">Direct navigation to key hospital operations desk modules:</p>

          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <button type="button" onclick="switchTab('opd')" style="background: #f0fdfa; border: 1px solid #99f6e4; color: #0f766e; padding: 10px 18px; border-radius: 6px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 13px;">
              <i class="fa-solid fa-stethoscope"></i> OPD Consultation
            </button>
            <button type="button" onclick="switchTab('ipd')" style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; padding: 10px 18px; border-radius: 6px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 13px;">
              <i class="fa-solid fa-bed"></i> Inpatient (IPD)
            </button>
           <button type="button" onclick="switchTab('billing')" style="background: #f0fdf4;">
  <i class="fa-solid fa-file-invoice-dollar" style="color: #0f766e;"></i> Invoices &amp; Billing
</button>
            <button type="button" onclick="switchTab('pharmacy')" style="background: #faf5ff; border: 1px solid #e9d5ff; color: #7e22ce; padding: 10px 18px; border-radius: 6px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 13px;">
              <i class="fa-solid fa-pills"></i> Pharmacy Inventory
            </button>
          </div>
        </div>
<!-- Right Side: Hospital Master Profile (Editable by Super Admin Only) -->
        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <div style="width: 44px; height: 44px; border-radius: 50%; background: #e6fffa; border: 1px solid #99f6e4; display: flex; align-items: center; justify-content: center; color: #0f766e; font-size: 18px;">
                <i class="fa-solid fa-user-shield"></i>
              </div>
              <div>
                <div id="dash-user-name" style="font-size: 15px; font-weight: 700; color: #0f172a;">Hospital Administrator</div>
                <div id="dash-user-role" style="font-size: 11px; font-weight: 600; color: #0f766e; text-transform: uppercase;">ADMIN (MANAGEMENT)</div>
              </div>
            </div>
            <!-- Edit Button: visible only to the Master Super Admin -->
            <button id="btn-edit-admin-profile" onclick="toggleAdminProfileEdit()" type="button" style="display: none; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 4px; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #0f766e; cursor: pointer;">
              <i class="fa-solid fa-pen-to-square"></i> Edit
            </button>
          </div>

          <!-- Display Mode (Default: Shows blanks if not yet configured) -->
          <div id="admin-profile-view" style="font-size: 12px; color: #64748b; display: flex; flex-direction: column; gap: 10px;">
            <div style="display: flex; justify-content: space-between;">
              <span style="font-weight: 500;">Member Since:</span>
              <strong id="dash-user-membersince" style="color: #334155;">__________</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="font-weight: 500;">Email:</span>
              <strong id="dash-user-email" style="color: #334155;">__________</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="font-weight: 500;">Mobile:</span>
              <strong id="dash-user-mobile" style="color: #334155;">__________</strong>
            </div>
          </div>

          <!-- Master Admin Edit Mode (Hidden until master clicks Edit) -->
          <form id="admin-profile-form" onsubmit="saveAdminProfile(event)" style="display: none; font-size: 12px; flex-direction: column; gap: 8px;">
            <div>
              <label style="display: block; font-weight: 600; color: #475569; margin-bottom: 2px;">Administrator Name</label>
              <input type="text" id="edit-admin-name" placeholder="Enter Full Name" style="width: 100%; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; box-sizing: border-box;">
            </div>
            <div>
              <label style="display: block; font-weight: 600; color: #475569; margin-bottom: 2px;">Member Since</label>
              <input type="date" id="edit-admin-membersince" style="width: 100%; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; box-sizing: border-box;">
            </div>
            <div>
              <label style="display: block; font-weight: 600; color: #475569; margin-bottom: 2px;">Email Address</label>
              <input type="email" id="edit-admin-email" placeholder="e.g. admin@yourhospital.com" style="width: 100%; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; box-sizing: border-box;">
            </div>
            <div>
              <label style="display: block; font-weight: 600; color: #475569; margin-bottom: 2px;">Mobile Number</label>
              <input type="text" id="edit-admin-mobile" placeholder="e.g. 9876543210" style="width: 100%; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; box-sizing: border-box;">
            </div>
            <div style="display: flex; gap: 8px; margin-top: 6px;">
              <button type="submit" style="flex: 1; background: #0f766e; color: white; border: none; padding: 6px; border-radius: 4px; font-weight: 600; cursor: pointer;">Save</button>
              <button type="button" onclick="toggleAdminProfileEdit()" style="flex: 1; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 6px; border-radius: 4px; cursor: pointer;">Cancel</button>
            </div>
          </form>
        </div>

      </div>
</div>
`;

   function renderAdminDashboard(payload = {}) {
  const mount = ensureMount('hospital-admin-dashboard-view');
  if (!mount) return;
  if (!mount.dataset.hydrated) {
    mount.innerHTML = ADMIN_DASHBOARD_HTML;
    mount.dataset.hydrated = '1';
  }
  ADMIN_STATE.lastSyncAt = new Date().toISOString();
  ArvionBus.emit('arvion:admin-sync', { view: 'dashboard', ...payload });
}
const SA_TABS_HTML = `
<section id="tab-sa-fees" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-invoices" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-accounts" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-labs" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-pharmacy" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-abha" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-nhcx" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-reports" class="tab-content" style="display:none;padding:24px 28px;"></section>
      <section id="tab-sa-settings" class="tab-content" style="display:none;padding:24px 28px;"></section>
      `;

  function renderAdminSaTabs(payload = {}) {
  const mount = ensureMount('arvion-sa-tabs-mount');
  if (!mount) return;
  if (!mount.dataset.hydrated) {
    mount.innerHTML = SA_TABS_HTML;
    mount.dataset.hydrated = '1';
  }
  if (payload.tab === 'sa-fees') notifyTariffChange({ source: 'sa-fees' });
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
    notifyTariffChange,
    renderAdminSaTabs
  };
  document.addEventListener('DOMContentLoaded', () => {
  renderAdminDashboard({ source: 'init' });
  renderAdminSaTabs({ source: 'init' });
});
})();
