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

  if (app && !document.getElementById("ph-top-sale-btn")) {
  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;justify-content:flex-end;padding:10px 20px 0;background:#faf8f5;";
  bar.innerHTML = `<button id="ph-top-sale-btn" type="button" onclick="window.enterPharmacyWorkspace();PH_STATE.posOpen=true;openPharmaSection(1);" style="padding:7px 14px;border:1px solid #f59e0b;border-radius:7px;background:#fef3c7;color:#78350f;font-weight:700;cursor:pointer;">Counter Sale</button>`;
  app.prepend(bar);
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

const PH_STATE = {
  medicines: [],
  sales: [],
  posOpen: false,
  medSubTab: 0,
  rows: [{ med: "", batch: "", exp: "", qty: 1, rate: 0, gst: 12, disc: 0 }]
};

const PH_MED_TABS = ["1. New Medicine", "2. Medicine List", "3. Batch and Expiry"];
const phInp = 'width:100%;padding:7px 9px;border:1px solid #fde68a;border-radius:6px;background:#fff;color:#78350f;font-size:13px;';
const phCard = 'background:#faf8f5;border:1px solid #fde68a;border-left:4px solid #78350f;border-radius:10px;padding:14px 16px;margin-bottom:12px;';
const phBtn = (bg, fg) => `padding:7px 12px;border:1px solid #f59e0b;border-radius:7px;background:${bg};color:${fg};font-weight:600;font-size:12px;cursor:pointer;`;

function renderPosDrawer() {
  if (!PH_STATE.posOpen) return "";
  const sum = PH_STATE.rows.reduce((a, r) => {
    const sub = (Number(r.qty) || 0) * (Number(r.rate) || 0);
    const net = sub - (sub * (Number(r.disc) || 0)) / 100;
    const tax = (net * (Number(r.gst) || 0)) / 100;
    return { net: a.net + net, tax: a.tax + tax, grand: a.grand + net + tax };
  }, { net: 0, tax: 0, grand: 0 });

  return `<div style="${phCard}background:#fef3c7;border-left-color:#134e4a;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="color:#134e4a;font-size:15px;">Quick Counter Sale</strong>
      <button type="button" onclick="PH_STATE.posOpen=false;openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Close</button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 2fr 1fr 1fr;gap:8px;margin-bottom:8px;">
      <select id="pos-lookup-type" style="${phInp}"><option>Mobile</option><option>UHID</option></select>
      <input id="pos-lookup-val" placeholder="Search by Mobile or UHID" style="${phInp}">
      <input id="pos-bill-date" type="date" value="${new Date().toISOString().slice(0,10)}" style="${phInp}">
      <input id="pos-token-no" placeholder="Slip / Token No." style="${phInp}">
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px;">
      <select id="pos-care-type" style="${phInp}"><option>OPD</option><option>IPD</option></select>
      <input id="pos-patient-ref" placeholder="Patient Name / UHID / Phone" style="${phInp}">
      <input id="pos-visit-rx" placeholder="OPD Visit / IPD Rx" style="${phInp}">
      <input id="pos-rx-items" placeholder="Prescribed Medicines" style="${phInp}">
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px;">
      <input id="pos-buyer" placeholder="Buyer Name" style="${phInp}">
      <input id="pos-phone" placeholder="Mobile" style="${phInp}">
      <input id="pos-address" placeholder="Address" style="${phInp}">
    </div>
    <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1.5fr;gap:8px;margin-bottom:10px;">
      <input id="pos-doctor" placeholder="Doctor Name" style="${phInp}">
      <select id="pos-rx-mode" style="${phInp}"><option>Rx Slip</option><option>Patient Stated</option></select>
      <select id="pos-visit-cat" style="${phInp}"><option>Walk-in</option><option>OPD</option><option>IPD</option></select>
      <input id="pos-remarks" placeholder="Remarks / Notes" style="${phInp}">
    </div>
    ${PH_STATE.rows.map((r, i) => `<div style="display:grid;grid-template-columns:2fr 1fr 1fr .8fr 1fr .8fr .8fr auto;gap:6px;margin-bottom:6px;">
      <input value="${r.med}" oninput="PH_STATE.rows[${i}].med=this.value" placeholder="Medicine" style="${phInp}">
      <input value="${r.batch}" oninput="PH_STATE.rows[${i}].batch=this.value" placeholder="Batch" style="${phInp}">
      <input type="date" value="${r.exp}" oninput="PH_STATE.rows[${i}].exp=this.value" style="${phInp}">
      <input type="number" min="1" value="${r.qty}" oninput="PH_STATE.rows[${i}].qty=this.value;openPharmaSection(1)" style="${phInp}">
      <input type="number" step="0.01" value="${r.rate}" oninput="PH_STATE.rows[${i}].rate=this.value;openPharmaSection(1)" placeholder="Rate" style="${phInp}">
      <input type="number" value="${r.gst}" oninput="PH_STATE.rows[${i}].gst=this.value;openPharmaSection(1)" placeholder="GST%" style="${phInp}">
      <input type="number" value="${r.disc}" oninput="PH_STATE.rows[${i}].disc=this.value;openPharmaSection(1)" placeholder="Disc%" style="${phInp}">
      <button type="button" onclick="PH_STATE.rows.splice(${i},1);if(!PH_STATE.rows.length)PH_STATE.rows.push({med:'',batch:'',exp:'',qty:1,rate:0,gst:12,disc:0});openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">x</button>
    </div>`).join("")}
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1.5fr;gap:8px;margin-top:8px;">
      <select id="pos-pay" style="${phInp}"><option>Cash</option><option>UPI</option><option>Card</option><option>Due</option></select>
      <input id="pos-paid-amt" type="number" step="0.01" placeholder="Paid Amount" style="${phInp}">
      <input id="pos-pay-date" type="date" value="${new Date().toISOString().slice(0,10)}" style="${phInp}">
      <input id="pos-txn-ref" placeholder="Ref / Txn No." style="${phInp}">
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;color:#78350f;font-size:13px;">
      <button type="button" onclick="PH_STATE.rows.push({med:'',batch:'',exp:'',qty:1,rate:0,gst:12,disc:0});openPharmaSection(1)" style="${phBtn("#faf8f5","#134e4a")}">+ Line</button>
      <div>Taxable: <b>${sum.net.toFixed(2)}</b> | GST: <b>${sum.tax.toFixed(2)}</b> | Total: <b>${sum.grand.toFixed(2)}</b></div>
      <button type="button" onclick="savePharmaSale(${sum.grand.toFixed(2)})" style="${phBtn("#134e4a","#faf8f5")}">Save Sale</button>
    </div>
  </div>`;
}

window.savePharmaSale = function (total) {
  PH_STATE.sales.unshift({
    buyer: document.getElementById("pos-buyer")?.value || "Walk-in",
    pay: document.getElementById("pos-pay")?.value || "Cash",
    total
  });
  PH_STATE.posOpen = false;
  openPharmaSection(1);
};

window.saveMedicineEntry = function (e) {
  e.preventDefault();
  const f = e.target;
  PH_STATE.medicines.unshift({
    name: f.medName.value.trim(),
    form: f.medForm.value,
    pack: f.packSize.value.trim(),
    mrp: Number(f.mrp.value || 0).toFixed(2),
    cost: Number(f.cost.value || 0).toFixed(2),
    gst: f.gst.value,
    stock: f.stock.value || 0,
    salt: f.salt.value.trim(),
    rx: f.rx.checked ? "Rx" : "OTC"
  });
  f.reset();
  openPharmaSection(1);
};

function renderNewMedicineSubTab() {
  return `${renderPosDrawer()}
    <form onsubmit="saveMedicineEntry(event)" style="${phCard}">
      <div style="font-weight:700;color:#134e4a;margin-bottom:10px;">Medicine Basics</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;">
        <input name="medName" required placeholder="Medicine Name" style="${phInp}">
        <select name="medForm" style="${phInp}"><option>Tablet</option><option>Capsule</option><option>Syrup</option><option>Injection</option><option>Ointment</option><option>Drops</option></select>
        <input name="packSize" placeholder="Pack (e.g. 10 Tabs)" style="${phInp}">
        <input name="maker" placeholder="Manufacturer" style="${phInp}">
        <input name="shelf" placeholder="Rack / Shelf" style="${phInp}">
        <input name="unit" placeholder="Unit (Strip / Bottle)" style="${phInp}">
      </div>
      <div style="font-weight:700;color:#134e4a;margin-bottom:10px;">Pricing, Tax & Stock</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">
        <input name="mrp" type="number" step="0.01" placeholder="MRP" style="${phInp}">
        <input name="cost" type="number" step="0.01" placeholder="Buy Rate" style="${phInp}">
        <input name="gst" type="number" value="12" placeholder="GST %" style="${phInp}">
        <input name="stock" type="number" placeholder="Opening Qty" style="${phInp}">
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <input name="salt" placeholder="Composition / Salt" style="${phInp}max-width:340px;">
        <label style="color:#78350f;font-size:13px;"><input type="checkbox" name="rx"> Prescription Only</label>
        <button type="submit" style="${phBtn("#134e4a","#faf8f5")}">Save Medicine</button>
      </div>
    </form>`;
}

window.openPharmaSection = function (idx) {
  document.querySelectorAll(".ph-nav-btn").forEach((btn, i) => {
    const active = i === idx;
    btn.style.background = active ? "rgba(255,255,255,0.14)" : "transparent";
    btn.style.color = "#faf8f5";
    btn.style.borderLeft = active ? "3px solid #f59e0b" : "3px solid transparent";
  });

  const stage = document.getElementById("pharma-stage");
  if (!stage) return;
  stage.style.background = "#faf8f5";

  if (idx !== 1) {
    stage.innerHTML = `<div style="${phCard}min-height:420px;"><h2 style="margin:0;color:#134e4a;font-size:18px;">${idx + 1}. ${PH_SECTIONS[idx]}</h2></div>`;
    return;
  }

  const topTabs = `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">${PH_MED_TABS.map((t, i) => {
    const isSel = PH_STATE.medSubTab === i;
    return `<button type="button" onclick="PH_STATE.medSubTab=${i};openPharmaSection(1)" style="padding:8px 14px;border-radius:7px;font-weight:700;font-size:13px;cursor:pointer;border:1px solid ${isSel ? "#134e4a" : "#fde68a"};background:${isSel ? "#134e4a" : "#faf8f5"};color:${isSel ? "#faf8f5" : "#78350f"};">${t}</button>`;
  }).join("")}</div>`;

  const body = PH_STATE.medSubTab === 0
    ? renderNewMedicineSubTab()
    : `<div style="${phCard}min-height:340px;"><h3 style="margin:0;color:#134e4a;font-size:16px;">${PH_MED_TABS[PH_STATE.medSubTab]}</h3></div>`;

  stage.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <h2 style="margin:0;color:#134e4a;font-size:18px;">2. All Medicines</h2>
      <button type="button" onclick="PH_STATE.medSubTab=0;PH_STATE.posOpen=!PH_STATE.posOpen;openPharmaSection(1)" style="${phBtn("#fef3c7","#78350f")}">Counter Sale</button>
    </div>
    ${topTabs}
    ${body}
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
