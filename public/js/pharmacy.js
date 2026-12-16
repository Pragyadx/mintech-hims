const PHARMA_CREDS = { id: "pharma@arvion.com", pass: "pharma236" };
const PHARMA_SECTIONS = [
  "Dashboard",
  "All Medicines",
  "All Reports & GST",
  "Counter Billing",
  "Refunds",
  "ABHA Cards",
  "Buying Stock",
  "Settings"
];

window.setPharmaAuthMode = function(mode) {
  const isId = mode === "id";
  document.getElementById("ph-form-id").style.display = isId ? "block" : "none";
  document.getElementById("ph-form-phone").style.display = isId ? "none" : "block";
  document.getElementById("ph-tab-id").style.background = isId ? "#0f766e" : "#fdfbf7";
  document.getElementById("ph-tab-id").style.color = isId ? "#fff" : "#5d4037";
  document.getElementById("ph-tab-ph").style.background = !isId ? "#0f766e" : "#fdfbf7";
  document.getElementById("ph-tab-ph").style.color = !isId ? "#fff" : "#5d4037";
};

window.initPharmaPhoneOtp = function() {
  const phone = document.getElementById("ph-phone").value.trim();
  if (!phone) return showToast("Enter mobile number", true);
  localStorage.setItem("arvion_pharma_pending_phone", phone);
  showToast("Phone OTP hook saved for hospital rollout");
};

window.loginPharmacy = function(e) {
  e.preventDefault();
  const id = document.getElementById("ph-id").value.trim().toLowerCase();
  const pass = document.getElementById("ph-pass").value;
  if (id !== PHARMA_CREDS.id || pass !== PHARMA_CREDS.pass) return showToast("Invalid Pharmacy ID or Password", true);
  sessionStorage.setItem("arvion_pharma_auth", JSON.stringify({
    id,
    phone: localStorage.getItem("arvion_pharma_pending_phone") || "",
    hospitalId: window.currentUser?.hospitalId || "arvion_central",
    role: "pharmacy"
  }));
  bootPharmacyWorkspace();
};

window.bootPharmacyWorkspace = function() {
  const authBox = document.getElementById("pharma-auth");
  const app = document.getElementById("pharma-app");
  if (!authBox || !app) return;
  authBox.style.display = "none";
  app.style.display = "grid";
  document.getElementById("pharma-nav").innerHTML = PHARMA_SECTIONS.map((name, i) =>
    `<button type="button" onclick="openPharmaSection(${i})" class="ph-nav-btn" style="text-align:left;padding:9px 12px;border:none;border-radius:6px;cursor:pointer;font-weight:600;background:${i===0?"#eab308":"transparent"};color:${i===0?"#3e2723":"#fdfbf7"};">${i+1}. ${name}</button>`
  ).join("") + `<button type="button" onclick="logoutPharmacy()" style="margin-top:auto;padding:8px;border:1px solid #facc15;border-radius:6px;background:transparent;color:#fef08a;cursor:pointer;">Lock Dept</button>`;
  openPharmaSection(0);
};

window.openPharmaSection = function(idx) {
  document.querySelectorAll(".ph-nav-btn").forEach((b, i) => {
    b.style.background = i === idx ? "#eab308" : "transparent";
    b.style.color = i === idx ? "#3e2723" : "#fdfbf7";
  });
  document.getElementById("pharma-stage").innerHTML = `<div style="background:#fff;border:1px solid #d7ccc8;border-left:4px solid #0f766e;border-radius:8px;padding:18px;"><h2 style="margin:0;color:#0f766e;">${PHARMA_SECTIONS[idx]}</h2></div>`;
};

window.logoutPharmacy = function() {
  sessionStorage.removeItem("arvion_pharma_auth");
  document.getElementById("pharma-app").style.display = "none";
  document.getElementById("pharma-auth").style.display = "block";
};

if (sessionStorage.getItem("arvion_pharma_auth")) window.addEventListener("DOMContentLoaded", bootPharmacyWorkspace);
