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

window.enterPharmacyWorkspace = function () {
  sessionStorage.setItem(
    "arvion_pharmacy_session",
    JSON.stringify({
      email: "pharma@arvion.com",
      phone: window.currentUser?.phone || "",
      role: "pharmacy",
      hospitalId: window.currentUser?.hospitalId || "arvion_central"
    })
  );
  bootPharmacyWorkspace();
};

function toggleNonPharmacyMenus(hide) {
  const sidebar = document.querySelector(".sidebar, aside, #sidebar");
  if (!sidebar) return;

  const nonPharmaLabels = [
    "invoices & billing",
    "opd invoices",
    "opd payments",
    "opd daily collection",
    "daily collection register",
    "total summary",
    "ipd advance & payments",
    "ipd invoices",
    "refunds",
    "patient referrals",
    "pharma actions",
    "stock ledger",
    "inward stock entry",
    "pos counter sale"
  ];

  sidebar.querySelectorAll("a, button, li, div").forEach((el) => {
    if (el.closest("#pharma-sidebar-8")) return;
    const text = (el.textContent || "").trim().toLowerCase();
    if (nonPharmaLabels.some((label) => text === label || text.startsWith(label + "\n"))) {
      el.style.display = hide ? "none" : "";
    }
  });
}

window.bootPharmacyWorkspace = function () {
  const authBox = document.getElementById("pharma-auth");
  const app = document.getElementById("pharma-app");
  if (authBox) authBox.style.display = "none";
  if (app) app.style.display = "block";

  toggleNonPharmacyMenus(true);

  const sidebar = document.querySelector(".sidebar, aside, #sidebar");
  if (sidebar) {
    let nav = document.getElementById("pharma-sidebar-8");
    if (!nav) {
      nav = document.createElement("div");
      nav.id = "pharma-sidebar-8";
      nav.style.cssText = "display:flex;flex-direction:column;gap:6px;padding:12px;";
      const storeLink = Array.from(sidebar.querySelectorAll("a, button, div")).find(
        (el) => (el.textContent || "").trim().toLowerCase() === "pharmacy store"
      );
      if (storeLink && storeLink.parentNode) {
        storeLink.parentNode.insertBefore(nav, storeLink.nextSibling);
      } else {
        sidebar.appendChild(nav);
      }
    }

    nav.innerHTML = PHARMA_SECTIONS.map(
      (name, i) =>
        `<button type="button" onclick="openPharmaSection(${i})" class="ph-nav-btn" style="text-align:left;padding:10px 14px;border:none;border-radius:8px;background:transparent;color:#fdfaf5;font-weight:600;cursor:pointer;">${i + 1}. ${name}</button>`
    ).join("");
  }

  openPharmaSection(0);
};

window.openPharmaSection = function (idx) {
  document.querySelectorAll(".ph-nav-btn").forEach((btn, i) => {
    btn.style.background = i === idx ? "#eab308" : "transparent";
    btn.style.color = i === idx ? "#3e2723" : "#fdfaf5";
  });

  const stage = document.getElementById("pharma-stage");
  if (stage) {
    stage.innerHTML = `<div style="background:#fdfaf5;border:1px solid #e6dccb;border-radius:12px;padding:24px;min-height:320px;color:#3e2723;"><h3 style="margin:0;color:#0f766e;">${idx + 1}. ${PHARMA_SECTIONS[idx]}</h3></div>`;
  }
};

window.logoutPharmacy = function () {
  sessionStorage.removeItem("arvion_pharmacy_session");
  toggleNonPharmacyMenus(false);
  const nav = document.getElementById("pharma-sidebar-8");
  if (nav) nav.remove();
};

document.addEventListener("DOMContentLoaded", () => {
  const user = window.currentUser || JSON.parse(sessionStorage.getItem("arvion_pharmacy_session") || "null");
  if (user && (user.role || "").toLowerCase().includes("pharmac")) {
    window.enterPharmacyWorkspace();
  }
});
