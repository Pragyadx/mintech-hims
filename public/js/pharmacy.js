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

  const replaceTargets = [
    "pharmacy store",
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
    if (el.id === "pharma-sidebar-8" || el.closest("#pharma-sidebar-8")) return;
    if (el.querySelector("#pharma-sidebar-8")) return;

    const text = (el.textContent || "").trim().toLowerCase();
    if (!text) return;

    const matchesTarget = replaceTargets.some((t) => text.includes(t));
    if (!matchesTarget) return;

    // Make sure this container doesn't hold unrelated menu items (like ArvionHIMS logo or Pharmacy Department footer)
    const hasUnrelatedText = Array.from(el.querySelectorAll("a, button, span, div")).some((child) => {
      if (child.closest("#pharma-sidebar-8")) return false;
      const cText = (child.textContent || "").trim().toLowerCase();
      return cText && !replaceTargets.some((t) => cText.includes(t));
    });

    if (!hasUnrelatedText) {
      if (hide) {
        el.style.setProperty("display", "none", "important");
      } else {
        el.style.removeProperty("display");
      }
    }
  });
}

window.bootPharmacyWorkspace = function () {
  const authBox = document.getElementById("pharma-auth");
  const app = document.getElementById("pharma-app");
  const innerNav = document.getElementById("pharma-nav");
  if (authBox) authBox.style.display = "none";
  if (innerNav) innerNav.style.display = "none";
  if (app) {
    app.style.display = "block";
    app.style.gridTemplateColumns = "1fr";
  }

  const sidebar = document.querySelector(".sidebar, aside, #sidebar");
  if (sidebar) {
    let nav = document.getElementById("pharma-sidebar-8");
    if (!nav) {
      nav = document.createElement("nav");
      nav.id = "pharma-sidebar-8";
      nav.style.cssText = "display:flex;flex-direction:column;gap:6px;padding:12px;";
      const storeEl = Array.from(sidebar.querySelectorAll("a, button, div, li")).find((el) =>
        (el.textContent || "").trim().toLowerCase().includes("pharmacy store")
      );
      if (storeEl && storeEl.parentNode) {
        storeEl.parentNode.insertBefore(nav, storeEl);
      } else {
        sidebar.appendChild(nav);
      }
    }

    nav.innerHTML = PHARMA_SECTIONS.map(
      (name, i) =>
        `<button type="button" onclick="openPharmaSection(${i})" class="ph-nav-btn" style="display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:10px 14px;border:none;border-radius:8px;background:transparent;color:#fdfaf5;font-weight:600;cursor:pointer;"><span>${i + 1}.</span><span>${name}</span></button>`
    ).join("");
  }

  toggleNonPharmacyMenus(true);
  openPharmaSection(0);
};

window.bootPharmacyWorkspace = function () {
  const authBox = document.getElementById("pharma-auth");
  const app = document.getElementById("pharma-app");
  if (authBox) authBox.style.display = "none";
  if (app) app.style.display = "block";

  const sidebar = document.querySelector(".sidebar, aside, #sidebar");
  if (sidebar) {
    let nav = document.getElementById("pharma-sidebar-8");
    if (!nav) {
      nav = document.createElement("nav");
      nav.id = "pharma-sidebar-8";
      nav.style.cssText = "display:flex;flex-direction:column;gap:6px;padding:10px 12px;";
      const firstNavItem = sidebar.querySelector("ul, nav > div, .nav-list") || sidebar;
      firstNavItem.appendChild(nav);
    }

    nav.innerHTML = PHARMA_SECTIONS.map(
      (name, i) =>
        `<button type="button" onclick="openPharmaSection(${i})" class="ph-nav-btn" style="display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:10px 14px;border:none;border-radius:8px;background:transparent;color:#fdfaf5;font-weight:600;cursor:pointer;"><span>${i + 1}.</span><span>${name}</span></button>`
    ).join("");
  }

  toggleNonPharmacyMenus(true);
  openPharmaSection(0);
};

window.openPharmaSection = function (idx) {
  document.querySelectorAll(".ph-nav-btn").forEach((btn, i) => {
    const isActive = i === idx;
    btn.style.background = isActive ? "rgba(255, 255, 255, 0.14)" : "transparent";
    btn.style.color = "#faf8f5";
    btn.style.borderLeft = isActive ? "3px solid #f59e0b" : "3px solid transparent";
  });

  const stage = document.getElementById("pharma-stage");
  if (!stage) return;
  const title = `${idx + 1}. ${PHARMA_SECTIONS[idx]}`;
  stage.style.background = "#faf8f5";
  stage.innerHTML = `
    <div style="background:#faf8f5;border:1px solid #fde68a;border-left:4px solid #78350f;border-radius:10px;padding:18px 20px;min-height:420px;">
      <h2 style="margin:0;color:#134e4a;font-size:18px;">${title}</h2>
    </div>
  `;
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
