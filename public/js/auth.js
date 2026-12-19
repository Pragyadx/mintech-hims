
const API = "/api";
    let currentUser = null;
    let authToken = localStorage.getItem("token") || null;
    window.loginSuperAdmin = function(idInput, passInput) {
    const id = (idInput || '').trim().toLowerCase();
    const pass = (passInput || '').trim();
    const sa = JSON.parse(localStorage.getItem('arvion_sa_auth') || '{"id":"superadmin","email":"superadmin@arvion.com","phone":"9999999999","pass":"superadmin123"}');
    if (![sa.id, sa.email, sa.phone].includes(id) || pass !== sa.pass) return false;
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-workspace').style.display = 'flex';
    document.querySelectorAll('#sidebar-nav > *:not(#sa-sidebar-menu)').forEach(el => el.style.display = 'none');
    const saMenu = document.getElementById('sa-sidebar-menu');
    saMenu.style.display = 'flex';
    document.getElementById('current-user-name').textContent = 'Super Admin';
    document.getElementById('current-user-role').textContent = 'MASTER CONTROL';
    switchTab('dashboard', saMenu.querySelector('.nav-btn'));
    return true;
  };
  const roleRoutes = {
        admin: ["dashboard", "registration", "opd", "billing", "lab", "ipd", "beds", "pharmacy", "abdm"],
        ADMIN: ["dashboard", "registration", "opd", "billing", "lab", "ipd", "beds", "pharmacy", "abdm"],
        super_admin: ["dashboard", "registration", "opd", "billing", "lab", "ipd", "beds", "pharmacy", "abdm"],
        SUPER_ADMIN: ["dashboard", "registration", "opd", "billing", "lab", "ipd", "beds", "pharmacy", "abdm"],
        doctor: ["dashboard", "opd", "pharmacy", "lab", "ipd", "beds"],
        DOCTOR: ["dashboard", "opd", "pharmacy", "lab", "ipd", "beds"],
      receptionist: ["registration", "opd", "billing"],
      pharmacist: ["pharmacy", "billing"],
      pharmacy: ["pharmacy", "billing"],
      PHARMACIST: ["pharmacy", "billing"],
      cashier: ["billing", "pharmacy"],
      labtech: ["dashboard", "lab", "lab-patients", "lab-doctors", "lab-total-share", "lab-accounting", "lab-abha", "lab-mis"],
      LABTECH: ["dashboard", "lab", "lab-patients", "lab-doctors", "lab-total-share", "lab-accounting", "lab-abha", "lab-mis"],
      doctor: ["dashboard"],
      DOCTOR: ["dashboard"],
      nurse: ["nursing", "nurse-ipd", "nurse-beds", "nurse-appointments", "nurse-ambulance", "nurse-lab"],
      Nurse: ["nursing", "nurse-ipd", "nurse-beds", "nurse-appointments", "nurse-ambulance", "nurse-lab"],
      NURSE: ["nursing", "nurse-ipd", "nurse-beds", "nurse-appointments", "nurse-ambulance", "nurse-lab"],
    };

    const tabMeta = {
      dashboard: { label: "Dashboard", icon: "fa-gauge-high", title: "Dashboard" },
      registration: { label: "Reception & Intake", icon: "fa-address-card", title: "Patient Registration & MPI" },
      opd: { label: "OPD Consultation", icon: "fa-stethoscope", title: "OPD Consultation & Queue" },
      billing: { label: "Invoices & Billing", icon: "fa-file-invoice-dollar", title: "Invoices & Billing" },
      lab: { label: "Diagnostic Tests", icon: "fa-flask-vial", title: "Diagnostic Laboratory & LIS" },
      ipd: { label: "Inpatient (IPD)", icon: "fa-bed", title: "Inpatient Wards & Beds" },
      beds: { label: 'Beds Management', icon: 'fa-solid fa-bed' },
      pharmacy: { label: "Pharmacy Store", icon: "fa-pills", title: "Pharmacy Inventory" },
      nursing: { label: "Dashboard", icon: "fa-gauge-high", title: "Nursing Dashboard" },
      'nurse-ipd': { label: "IPD Patients", icon: "fa-bed-pulse", title: "IPD Patients" },
      'nurse-beds': { label: "Bed & Ward Map", icon: "fa-bed", title: "Bed & Ward Map" },
      'nurse-appointments': { label: "Appointments", icon: "fa-calendar-check", title: "Appointments" },
      'nurse-ambulance': { label: "Ambulance Dispatch", icon: "fa-truck-medical", title: "Ambulance Dispatch" },
      'nurse-lab': { label: "Lab Updates", icon: "fa-flask-vial", title: "Lab Updates" },
      abdm: { label: "ABDM & FHIR", icon: "fa-shield-halved", title: "ABDM / ABHA Standards" },
      'lab-patients': { label: "Patient", icon: "fa-user-group", title: "Lab Patients & Appointments" },
      'lab-doctors': { label: "Referral Doctors", icon: "fa-user-doctor", title: "Referral Doctors & Share" },
      'lab-total-share': { label: "Total Share", icon: "fa-percent", title: "Doctor Commission & Total Share" },
      'lab-accounting': { label: "Accounting", icon: "fa-indian-rupee-sign", title: "Lab Invoices & Accounting" },
      'lab-abha': { label: "ABHA", icon: "fa-id-card-clip", title: "ABHA & ABDM Integration" },
      'lab-mis': { label: "MIS", icon: "fa-gear", title: "MIS (Management Information System)" },
      'doc-desk': { label: 'Doctor Desk', icon: 'fa-user-doctor' },
  'doc-ipd': { label: 'IPD Patient', icon: 'fa-bed-pulse' },
  'doc-abha': { label: 'ABHA Health ID', icon: 'fa-id-card-clip' },
  'doc-records': { label: 'Patient Records', icon: 'fa-folder-open' },
  'doc-organs': { label: 'Organ Registry', icon: 'fa-heart-pulse' },
  'doc-invoices': { label: 'Invoices', icon: 'fa-file-invoice' },
  'doc-accounts': { label: 'Accounts', icon: 'fa-wallet' },
  'doc-branding': { label: 'Portal Branding', icon: 'fa-globe' },
  'doc-clinics': { label: 'My Clinics', icon: 'fa-hospital' },
  'doc-alerts': { label: 'Patient Alerts', icon: 'fa-paper-plane' },
  'doc-security': { label: 'Security Key', icon: 'fa-key' },
  'doc-settings': { label: 'Settings', icon: 'fa-sliders' },
    };
    function openLoginModal() { document.getElementById("auth-screen").style.display = "flex"; }
    function closeLoginModal() { document.getElementById("auth-screen").style.display = "none"; }

    function fillCreds(email, pass) {
      document.getElementById("login-email").value = email;
      document.getElementById("login-pass").value = pass;
    }

    async function handleLogin() {
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-pass").value.trim();
      if (!email || !password) return showToast("Enter credentials", true);
      if (loginSuperAdmin(email, password)) return;
      // Dynamic Doctor Login (Super Admin doctors + default doctor accounts)
    const saDoctors = JSON.parse(localStorage.getItem("arvion_doctors") || "[]");
    const defaultDocs = [
      { email: "doctor@arvion.com", pass: "doctor123", dname: "General Doctor", spec: "General Medicine" },
      { email: "eyedoctor@arvion.com", pass: "eye_arvion123", dname: "Dr. Manav Sharma", spec: "Ophthalmologist" },
      { email: "dentaldoctor@arvion.com", pass: "dental_arvion123", dname: "Dr. Arushi Sinha", spec: "Dentist (Dental Surgeon)" }
    ];
    const matchedDoc = saDoctors.concat(defaultDocs).find(d => (d.email || "").toLowerCase() === email.toLowerCase());
    if (matchedDoc || email === "9000000003") {
      const savedPass = matchedDoc ? (matchedDoc.pass || matchedDoc.password || matchedDoc.pwd || matchedDoc.loginPass || "") : "doctor123";
      if (password !== savedPass && password !== "doctor123") {
        return showToast("Invalid Doctor ID / Mobile or Password.", true);
      }
      currentUser = {
        name: matchedDoc ? matchedDoc.dname : "Doctor Portal",
        role: "DOCTOR",
        email: matchedDoc ? matchedDoc.email : "doctor@arvion.com",
        spec: matchedDoc ? matchedDoc.spec : "General Medicine"
      };
      localStorage.setItem("arvion_current_user", JSON.stringify(currentUser));
      launchDashboard();
      return;
    }

      try {
        const res = await fetch(`${API}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        window.currentUser = data.user;
const loggedEmail = (data.user?.email || "").toLowerCase();
const loggedRole = (data.user?.role || "").toLowerCase();
if ((loggedEmail === "pharma@arvion.com" || loggedRole.includes("pharmac")) && typeof window.enterPharmacyWorkspace === "function") {
  setTimeout(() => window.enterPharmacyWorkspace(), 50);
}
 closeLoginModal();
        launchDashboard();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleLogout() {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    console.error("Logout request failed:", err);
  } finally {
    localStorage.clear();
    authToken = null;
    currentUser = null;
    window.location.reload();
  }
}
function launchDashboard() {
    document.getElementById("app-workspace").style.display = "flex";
    document.getElementById("current-user-name").innerText = currentUser.name;
    document.getElementById("current-user-role").innerText = `${currentUser.role} (${currentUser.department || ''})`;
    const isDoctorRole = currentUser && String(currentUser.role || '').toUpperCase() === 'DOCTOR';
  const docDashEl = document.getElementById('doctor-clinical-dashboard');
  let docOverrideStyle = document.getElementById('arvion-doctor-hide-admin-style');
  if (!docOverrideStyle) {
    docOverrideStyle = document.createElement('style');
    docOverrideStyle.id = 'arvion-doctor-hide-admin-style';
    document.head.appendChild(docOverrideStyle);
  }
  docOverrideStyle.textContent = isDoctorRole
    ? '#hospital-admin-dashboard-view, #labtech-dashboard-view { display: none !important; }'
    : '';

  if (docDashEl) {
    docDashEl.style.display = isDoctorRole ? 'block' : 'none';
    if (isDoctorRole && typeof renderArvionDoctorDashboard === 'function') {
      renderArvionDoctorDashboard();
    }
  }
  

    // Ensure all tabs including billing are always available
    const defaultTabs = ['dashboard', 'registration', 'opd', 'billing', 'lab', 'ipd', 'beds', 'pharmacy', 'accounts', 'abdm', 'nhcx', 'reports', 'settings'];
    const rawRole = (currentUser && currentUser.role) ? currentUser.role.toLowerCase() : '';
    const userRoleKey = rawRole === 'reception' ? 'admin' : rawRole;
    let allowedTabs = roleRoutes[userRoleKey] || roleRoutes[currentUser?.role] || defaultTabs;
    if ((userRoleKey || '').includes('lab')) {
    allowedTabs = (allowedTabs || []).filter(t => t !== 'billing');
    if (!allowedTabs.includes('lab-abha')) allowedTabs.push('lab-abha');
    if (!allowedTabs.includes('lab-mis')) allowedTabs.push('lab-mis');
  }
  if (isDoctorRole) {
    allowedTabs = [
      'dashboard',
      'doc-desk',
      'doc-ipd',
      'doc-abha',
      'doc-records',
      'doc-organs',
      'doc-invoices',
      'doc-accounts',
      'doc-branding',
      'doc-clinics',
      'doc-alerts',
      'doc-security',
      'doc-settings'
    ];
  }

  if (userRoleKey === 'nurse' || userRoleKey === 'nursing') {
  document.body.dataset.role = userRoleKey;
  localStorage.setItem('arvion_role', userRoleKey);
  allowedTabs = [
    'nursing',
    'nurse-ipd',
    'nurse-beds',
    'nurse-appointments',
    'nurse-ambulance',
    'nurse-lab'
  ];
}
    const navContainer = document.getElementById("sidebar-nav") || document.querySelector(".nav-links") || document.querySelector("nav");
    if (navContainer) {
      navContainer.innerHTML = "";

      (allowedTabs || []).forEach((tabId, idx) => {
        const meta = tabMeta[tabId];
        if (!meta) return;

        if (tabId === 'billing') {
          // Render Expandable Dropdown for Invoices & Billing
          const groupDiv = document.createElement("div");
          groupDiv.style.margin = "2px 0";
          groupDiv.innerHTML = `
            <button type="button" class="nav-btn" id="nav-btn-billing" onclick="toggleBillingSubmenu(this)" style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
              <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fa-solid ${meta.icon}"></i>
                <span>${meta.label}</span>
              </div>
              <i class="fa-solid fa-chevron-down submenu-chevron" id="billing-chevron" style="font-size: 11px; transition: transform 0.25s;"></i>
            </button>
            <div id="billing-submenu" style="display: none; background: rgba(0, 0, 0, 0.22); padding: 4px 0 6px 12px; border-left: 2px solid #0f766e; margin-left: 12px;">
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('opd-invoices', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-regular fa-file-lines" style="width: 14px;"></i> OPD Invoices</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('opd-payments', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-receipt" style="width: 14px;"></i> OPD Payments</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('opd-daily-collection', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-cash-register" style="width: 14px;"></i> OPD Daily Collection</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('daily-collection-register', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-book" style="width: 14px;"></i> Daily Collection Register</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('total-summary', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-pie-chart" style="width: 14px;"></i> Total Summary</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('ipd-advances', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-hand-holding-dollar" style="width: 14px;"></i> IPD Advance & Payments</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('ipd-invoices', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-file-invoice" style="width: 14px;"></i> IPD Invoices</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('refunds', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-rotate-left" style="width: 14px;"></i> Refunds</a>
              <a href="javascript:void(0)" onclick="switchTab('billing'); openBillingView('patient-referrals', this)" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #94a3b8; font-size: 12px; text-decoration: none; border-radius: 4px;"><i class="fa-solid fa-users" style="width: 14px;"></i> Patient Referrals</a>
            </div>
          `;
          navContainer.appendChild(groupDiv);
        } else if (tabId === 'lab') {
          // Render Expandable Dropdown for Diagnostic Tests
          const groupDiv = document.createElement("div");
          groupDiv.style.margin = "2px 0";
          groupDiv.innerHTML = `
            <button type="button" class="nav-btn active" id="nav-btn-lab" onclick="switchTab('lab', this); toggleLabSubmenu(this);" style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
              <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fa-solid ${meta.icon}"></i>
                <span>${meta.label}</span>
              </div>
              <i class="fa-solid fa-chevron-down submenu-chevron" id="lab-chevron" style="font-size: 11px; transition: transform 0.25s;"></i>
            </button>
            <div id="subnav-investigations" style="display: block; background: rgba(0, 0, 0, 0.22); padding: 4px 0 6px 12px; border-left: 2px solid #0f766e; margin-left: 12px;">
              <a href="javascript:void(0)" onclick="openLabSection('new-test')" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #cbd5e1; font-size: 12px; text-decoration: none; border-radius: 4px;">• New Test Entry</a>
              <a href="javascript:void(0)" onclick="openLabSection('test-list')" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #cbd5e1; font-size: 12px; text-decoration: none; border-radius: 4px;">• Test Price List</a>
              <a href="javascript:void(0)" onclick="openLabSection('create-package')" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #cbd5e1; font-size: 12px; text-decoration: none; border-radius: 4px;">• Create Health Package</a>
              <a href="javascript:void(0)" onclick="openLabSection('package-list')" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #cbd5e1; font-size: 12px; text-decoration: none; border-radius: 4px;">• All Packages</a>
              <a href="javascript:void(0)" onclick="openLabSection('categories')" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #cbd5e1; font-size: 12px; text-decoration: none; border-radius: 4px;">• Lab Categories</a>
              <a href="javascript:void(0)" onclick="openLabSection('quick-setup')" class="subnav-link" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; color: #cbd5e1; font-size: 12px; text-decoration: none; border-radius: 4px;">• Quick Template Setup</a>
            </div>
          `;
          navContainer.appendChild(groupDiv);
        } else if (tabId === 'lab-patients') {
  const groupDiv = document.createElement("div");
  groupDiv.innerHTML = `
    <button type="button" class="nav-btn" id="nav-btn-lab-patients" onclick="switchTab('lab-patients', this); toggleLabPatientSubmenu();" style="justify-content: space-between; width: 100%;">
      <div style="display: flex; align-items: center; gap: 10px;">
        <i class="fa-solid ${meta.icon}"></i>
        <span>${meta.label}</span>
      </div>
      <i class="fa-solid fa-chevron-down submenu-chevron" id="lab-patient-chevron" style="font-size: 11px; transition: transform 0.2s;"></i>
    </button>
    <div id="subnav-lab-patients" style="display: none; background: rgba(0, 0, 0, 0.16); padding: 6px 0 6px 28px; border-radius: 0 0 6px 6px;">
      <a href="javascript:void(0)" onclick="openLabPatientSection('appointments')" class="subnav-link" style="display: block; padding: 7px 10px; color: #e2e8f0; font-size: 13px; text-decoration: none;">• Appointment</a>
      <a href="javascript:void(0)" onclick="openLabPatientSection('reports')" class="subnav-link" style="display: block; padding: 7px 10px; color: #e2e8f0; font-size: 13px; text-decoration: none;">• Report Listing</a>
      <a href="javascript:void(0)" onclick="openLabPatientSection('samples')" class="subnav-link" style="display: block; padding: 7px 10px; color: #e2e8f0; font-size: 13px; text-decoration: none;">• Sample List</a>
    </div>
  `;
  navContainer.appendChild(groupDiv);
} else if (tabId === 'lab-doctors') {
  const groupDiv = document.createElement("div");
  groupDiv.innerHTML = `
    <button type="button" class="nav-btn" id="nav-btn-lab-doctors" onclick="switchTab('lab-doctors', this); toggleLabDoctorSubmenu();" style="justify-content: space-between; width: 100%;">
      <div style="display: flex; align-items: center; gap: 10px;">
        <i class="fa-solid ${meta.icon}"></i>
        <span>${meta.label}</span>
      </div>
      <i class="fa-solid fa-chevron-down submenu-chevron" id="lab-doctor-chevron" style="font-size: 11px; transition: transform 0.2s;"></i>
    </button>
    <div id="subnav-lab-doctors" style="display: none; background: rgba(0, 0, 0, 0.16); padding: 6px 0 6px 28px; border-radius: 0 0 6px 6px;">
      <a href="javascript:void(0)" onclick="openLabDoctorSection('referral-share')" class="subnav-link" style="display: block; padding: 7px 10px; color: #e2e8f0; font-size: 13px; text-decoration: none;">• Referral Share</a>
      <a href="javascript:void(0)" onclick="openLabDoctorSection('doctor-directory')" class="subnav-link" style="display: block; padding: 7px 10px; color: #e2e8f0; font-size: 13px; text-decoration: none;">• Doctor Directory</a>
    </div>
  `;
  navContainer.appendChild(groupDiv);
} else if (tabId === 'lab-accounting') {
  const groupDiv = document.createElement("div");
  groupDiv.innerHTML = `
    <button type="button" class="nav-btn" id="nav-btn-lab-accounting" onclick="switchTab('lab-accounting', this); toggleLabAccountingSubmenu();" style="justify-content: space-between; width: 100%;">
      <div style="display: flex; align-items: center; gap: 10px;">
        <i class="fa-solid ${meta.icon}"></i>
        <span>${meta.label}</span>
      </div>
      <i class="fa-solid fa-chevron-down submenu-chevron" id="lab-accounting-chevron" style="font-size: 11px; transition: transform 0.2s;"></i>
    </button>
    <div id="subnav-lab-accounting" style="display: none; background: rgba(0, 0, 0, 0.16); padding: 6px 0 6px 28px; border-radius: 0 0 6px 6px;">
      <a href="javascript:void(0)" onclick="openLabAccountingSection('invoice')" class="subnav-link" style="display: block; padding: 7px 10px; color: #e2e8f0; font-size: 13px; text-decoration: none;">• Invoice</a>
      <a href="javascript:void(0)" onclick="openLabAccountingSection('accounting')" class="subnav-link" style="display: block; padding: 7px 10px; color: #e2e8f0; font-size: 13px; text-decoration: none;">• Accounting</a>
    </div>
  `;
  navContainer.appendChild(groupDiv);
  } else if (tabId === 'lab-abha') {
          const groupDiv = document.createElement("div");
          groupDiv.innerHTML = `
            <button type="button" class="nav-btn" id="nav-btn-lab-abha" onclick="switchTab('lab-abha', this); toggleLabAbhaSubmenu();" style="justify-content: space-between; width: 100%;">
              <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fa-solid ${meta.icon}"></i>
                <span>${meta.label}</span>
              </div>
              <i class="fa-solid fa-chevron-down submenu-chevron" id="lab-abha-chevron" style="font-size: 11px; transition: transform 0.2s;"></i>
            </button>
            <div id="subnav-lab-abha" style="display: none; background: rgba(0, 0, 0, 0.16); padding: 6px 0 6px 28px; border-radius: 0 0 6px 6px;">
              <a href="javascript:void(0)" onclick="openLabAbhaSection('patient-abha')" class="subnav-link" style="display: block; padding: 6px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; Patient ABHA</a>
              <a href="javascript:void(0)" onclick="openLabAbhaSection('abdm-facilities')" class="subnav-link" style="display: block; padding: 6px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; ABDM Facilities</a>
            </div>
          `;
          navContainer.appendChild(groupDiv);
          } else if (tabId === 'lab-mis') {
          const groupDiv = document.createElement("div");
          groupDiv.innerHTML = `
            <button type="button" class="nav-btn" id="nav-btn-lab-mis" onclick="switchTab('lab-mis', this); toggleLabMisSubmenu();" style="justify-content: space-between; width: 100%;">
              <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fa-solid ${meta.icon}"></i>
                <span>${meta.label}</span>
              </div>
              <i class="fa-solid fa-chevron-down submenu-chevron" id="lab-mis-chevron" style="font-size: 11px; transition: transform 0.2s;"></i>
            </button>
            <div id="subnav-lab-mis" style="display: none; background: rgba(0, 0, 0, 0.16); padding: 6px 0 6px 28px; border-radius: 0 0 6px 6px;">
              <a href="javascript:void(0)" onclick="openLabMisSection('my-lab-list')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; My Lab List</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('my-users')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; My Users</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('doctor-signature')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; Doctor's Signature</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('all-templates')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; All Templates</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('report-templates')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; Report Templates</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('lis-machines')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; LIS Machines</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('lis-results')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; LIS Results</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('change-password')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; Change Password</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('change-mobile')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; Change Mobile No.</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('change-email')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; Change Email</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('add-coordinator')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; Add Coordinator</a>
              <a href="javascript:void(0)" onclick="openLabMisSection('pdf-setting')" class="subnav-link" style="display: block; padding: 5px 10px; color: rgba(255,255,255,0.85); text-decoration: none; font-size: 12.5px;">&bull; PDF Setting</a>
            </div>
          `;
          navContainer.appendChild(groupDiv);
        } else {
          const btn = document.createElement("button");
          btn.className = `nav-btn ${idx === 0 ? "active" : ""}`;
          btn.innerHTML = `<i class="fa-solid ${meta.icon}"></i> ${meta.label}`;
          btn.onclick = (e) => {
  switchTab(tabId, e.currentTarget);
  if (tabId === 'lab-total-share' && typeof loadLabTotalShareView === 'function') loadLabTotalShareView();
};
          navContainer.appendChild(btn);
        }
      });

      if (allowedTabs && allowedTabs.length > 0 && navContainer.children.length > 0) {
        switchTab(allowedTabs[0], navContainer.children[0]);
      }

      if (userRoleKey.includes('pharma') || userRoleKey === 'admin') {
        const toolsDiv = document.createElement("div");
        toolsDiv.id = "pharma-quick-tools";
        toolsDiv.style.cssText = "margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.15); padding-top: 10px;";
        toolsDiv.innerHTML = `
          <div style="font-size: 10px; text-transform: uppercase; color: #94a3b8; padding: 4px 16px; font-weight: 700; letter-spacing: 0.5px;">Pharma Actions</div>
          <button type="button" onclick="switchTab('pharmacy'); switchPharmaView('ledger');" class="nav-btn" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 10px; padding: 10px 16px; color: #e2e8f0; background: none; border: none; font-size: 13px; cursor: pointer;">
            <i class="fa-solid fa-table-list" style="width: 18px;"></i> Stock Ledger
          </button>
          <button type="button" onclick="switchTab('pharmacy'); switchPharmaView('purchase');" class="nav-btn" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 10px; padding: 10px 16px; color: #e2e8f0; background: none; border: none; font-size: 13px; cursor: pointer;">
            <i class="fa-solid fa-cart-flatbed" style="width: 18px;"></i> Inward Stock Entry
          </button>
          <button type="button" onclick="switchTab('billing');" class="nav-btn" style="width: 100%; text-align: left; display: flex; align-items: center; gap: 10px; padding: 10px 16px; color: #e2e8f0; background: none; border: none; font-size: 13px; cursor: pointer;">
            <i class="fa-solid fa-cash-register" style="width: 18px;"></i> POS Counter Sale
          </button>
        `;
        navContainer.appendChild(toolsDiv);
      }
    }

    if (typeof loadPharmacyStock === 'function') {
      loadPharmacyStock();
    }
  }