const PHARMA_CREDS = { id: "pharma@arvion.com", pass: "pharma236" };
const PHARMA_SECTIONS = [
  "Dashboard",
  "All Medicines",
  "All Reports & GST",
  "Counter Billing",
  "Refunds",
  "ABHA Cards",
  "Buying Medicine",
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
  const phInp = 'width:100%;padding:8px 10px;border:1px solid #fde68a;border-radius:7px;background:#fff;box-sizing:border-box;';
  const phBtn = (bg, fg) => `padding:8px 16px;border-radius:7px;border:none;background:${bg};color:${fg};font-weight:600;cursor:pointer;`;

  return `
    <div style="display:flex;gap:8px;margin-bottom:14px;">
      <button id="btn-med-mode-single" type="button" onclick="setMedAddMode('single')"
        style="padding:7px 14px;border-radius:8px;border:1px solid #134e4a;background:#134e4a;color:#faf8f5;font-weight:600;cursor:pointer;">
        + Add Single Medicine
      </button>
      <button id="btn-med-mode-bulk" type="button" onclick="setMedAddMode('bulk')"
        style="padding:7px 14px;border-radius:8px;border:1px solid #fde68a;background:#fef3c7;color:#78350f;font-weight:600;cursor:pointer;">
        ++ Add Multiple Medicines
      </button>
    </div>

    <!-- Bulk Add Panel -->
    <div id="med-bulk-wrap" style="display:none;background:#faf8f5;border:1px solid #fde68a;border-radius:10px;padding:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="color:#134e4a;">Bulk Medicine Entry</strong>
        <div style="display:flex;gap:8px;">
          <button type="button" onclick="addBulkMedRow()"
            style="padding:6px 12px;border-radius:6px;border:1px solid #fde68a;background:#fef3c7;color:#78350f;font-weight:600;cursor:pointer;">
            + Add Row
          </button>
          <button type="button" onclick="saveBulkMedicines()"
            style="padding:6px 14px;border-radius:6px;border:none;background:#134e4a;color:#faf8f5;font-weight:600;cursor:pointer;">
            Save All Medicines
          </button>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="background:#fef3c7;color:#78350f;text-align:left;">
              <th style="padding:8px;">Medicine Name*</th>
              <th style="padding:8px;">Type</th>
              <th style="padding:8px;">Pack</th>
              <th style="padding:8px;">MRP</th>
              <th style="padding:8px;">Buy Rate</th>
              <th style="padding:8px;">GST %</th>
              <th style="padding:8px;">Opening Qty</th>
              <th style="padding:8px;width:48px;">Del</th>
            </tr>
          </thead>
          <tbody id="med-bulk-tbody"></tbody>
        </table>
      </div>
    </div>

    <!-- Single Medicine Form -->
    <div id="med-single-wrap">
      <form onsubmit="saveMedicineEntry(event)" style="display:flex;flex-direction:column;gap:12px;background:#faf8f5;border:1px solid #fde68a;border-radius:10px;padding:16px;">
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
          <input name="name" required placeholder="Medicine Name" style="${phInp}">
          <select name="form" style="${phInp}">
            <option>Tablet</option><option>Syrup</option><option>Capsule</option>
            <option>Injection</option><option>Ointment</option><option>Drops</option>
          </select>
          <input name="pack" placeholder="Pack (e.g. 10 Tabs)" style="${phInp}">
          <input name="maker" placeholder="Manufacturer" style="${phInp}">
          <input name="rack" placeholder="Rack / Shelf" style="${phInp}">
          <input name="unit" placeholder="Unit (Strip / Bottle)" style="${phInp}">
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;">
          <input name="mrp" type="number" step="0.01" placeholder="MRP" style="${phInp}">
          <input name="cost" type="number" step="0.01" placeholder="Buy Rate" style="${phInp}">
          <input name="gst" type="number" value="12" placeholder="GST %" style="${phInp}">
          <input name="stock" type="number" placeholder="Opening Qty" style="${phInp}">
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <input name="salt" placeholder="Composition / Salt" style="${phInp}max-width:340px;">
          <label style="color:#78350f;font-size:13px;"><input type="checkbox" name="rx"> Prescription Only</label>
          <button type="submit" style="${phBtn('#134e4a','#faf8f5')}">Save Medicine</button>
        </div>
      </form>
    </div>
  `;
}

window.MED_ADD_MODE = window.MED_ADD_MODE || 'single';
window.setMedAddMode = function(mode) {
  window.MED_ADD_MODE = mode;
  const singleEl = document.getElementById('med-single-wrap');
  const bulkEl = document.getElementById('med-bulk-wrap');
  const b1 = document.getElementById('btn-med-mode-single');
  const b2 = document.getElementById('btn-med-mode-bulk');
  if (!singleEl || !bulkEl) return;
  const isSingle = mode === 'single';
  singleEl.style.display = isSingle ? 'block' : 'none';
  bulkEl.style.display = isSingle ? 'none' : 'block';
  if (b1 && b2) {
    b1.style.background = isSingle ? '#134e4a' : '#fef3c7';
    b1.style.color = isSingle ? '#faf8f5' : '#78350f';
    b2.style.background = !isSingle ? '#134e4a' : '#fef3c7';
    b2.style.color = !isSingle ? '#faf8f5' : '#78350f';
  }
  if (!isSingle && !document.querySelector('#med-bulk-tbody tr')) {
    window.addBulkMedRow(); window.addBulkMedRow(); window.addBulkMedRow();
  }
};

window.addBulkMedRow = function() {
  const tb = document.getElementById('med-bulk-tbody');
  if (!tb) return;
  const tr = document.createElement('tr');
  tr.style.borderBottom = '1px solid #fde68a';
  tr.innerHTML = `
    <td style="padding:6px;"><input class="bm-name" placeholder="Medicine Name*" style="width:100%;padding:6px;border:1px solid #fde68a;border-radius:6px;background:#fff;"></td>
    <td style="padding:6px;"><select class="bm-form" style="width:100%;padding:6px;border:1px solid #fde68a;border-radius:6px;background:#fff;"><option>Tablet</option><option>Syrup</option><option>Capsule</option><option>Injection</option><option>Ointment</option><option>Drops</option></select></td>
    <td style="padding:6px;"><input class="bm-pack" placeholder="e.g. 10 Tabs" style="width:100%;padding:6px;border:1px solid #fde68a;border-radius:6px;background:#fff;"></td>
    <td style="padding:6px;"><input class="bm-mrp" type="number" step="0.01" placeholder="MRP" style="width:100%;padding:6px;border:1px solid #fde68a;border-radius:6px;background:#fff;"></td>
    <td style="padding:6px;"><input class="bm-cost" type="number" step="0.01" placeholder="Buy Rate" style="width:100%;padding:6px;border:1px solid #fde68a;border-radius:6px;background:#fff;"></td>
    <td style="padding:6px;"><input class="bm-gst" type="number" value="12" style="width:100%;padding:6px;border:1px solid #fde68a;border-radius:6px;background:#fff;"></td>
    <td style="padding:6px;"><input class="bm-stock" type="number" value="0" style="width:100%;padding:6px;border:1px solid #fde68a;border-radius:6px;background:#fff;"></td>
    <td style="padding:6px;text-align:center;"><button type="button" onclick="this.closest('tr').remove()" style="background:#fef3c7;color:#78350f;border:1px solid #fde68a;border-radius:6px;padding:4px 8px;cursor:pointer;">✕</button></td>
  `;
  tb.appendChild(tr);
};

window.saveBulkMedicines = function() {
  const rows = [...document.querySelectorAll('#med-bulk-tbody tr')];
  const items = rows.map(r => ({
    name: r.querySelector('.bm-name').value.trim(),
    form: r.querySelector('.bm-form').value,
    pack: r.querySelector('.bm-pack').value.trim(),
    mrp: parseFloat(r.querySelector('.bm-mrp').value) || 0,
    cost: parseFloat(r.querySelector('.bm-cost').value) || 0,
    gst: parseFloat(r.querySelector('.bm-gst').value) || 0,
    stock: parseInt(r.querySelector('.bm-stock').value, 10) || 0,
    rx: 'OTC'
  })).filter(x => x.name);
  if (!items.length) return alert('Enter at least 1 medicine name.');
  if (typeof PH_STATE !== 'undefined' && Array.isArray(PH_STATE.medicines)) {
    PH_STATE.medicines.push(...items);
  }
  alert(`${items.length} medicine(s) added.`);
  if (typeof openPharmaSection === 'function') openPharmaSection(1);
};


PH_STATE.q = PH_STATE.q || ""; PH_STATE.per = PH_STATE.per || 10; PH_STATE.page = PH_STATE.page || 1;
PH_STATE.modal = PH_STATE.modal || null; PH_STATE.dupQ = PH_STATE.dupQ || ""; PH_STATE.dupSel = PH_STATE.dupSel || [];

const phRows = () => {
  const q = (PH_STATE.q || "").toLowerCase().trim();
  const list = PH_STATE.medicines.map((m, idx) => ({ ...m, idx }));
  return q ? list.filter(m => [m.name, m.maker, m.form, m.pack].some(v => String(v || "").toLowerCase().includes(q))) : list;
};

window.exportMedCsv = () => {
  const h = ["Code","Medicine","Maker","Qty","Pack","Case","MRP","Sell Rate","Added"];
  const rows = PH_STATE.medicines.map((m, i) => [i+1, m.name, m.maker||"-", m.stock||0, m.pack||0, m.caseQty||0, m.mrp||0, m.sellRate||m.mrp||0, m.added||""]);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([[h, ...rows].map(r => r.join(",")).join("\n")], { type: "text/csv" }));
  a.download = "arvion-medicines.csv"; a.click();
};

window.downloadMedTemplate = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["name,maker,form,pack,caseQty,mrp,sellRate,gst,stock\nParacetamol 500,Cipla,Tablet,10,50,30,28,12,100"], { type: "text/csv" }));
  a.download = "medicine-template.csv"; a.click();
};

window.importMedCsv = (e) => {
  const file = e.target.files?.[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    r.result.split(/\r?\n/).slice(1).filter(Boolean).forEach(line => {
      const [name, maker, form, pack, caseQty, mrp, sellRate, gst, stock] = line.split(",").map(x => (x || "").trim());
      if (name) PH_STATE.medicines.unshift({ name, maker, form: form||"Tablet", pack: pack||0, caseQty: caseQty||0, mrp: mrp||0, sellRate: sellRate||mrp||0, gst: gst||12, stock: stock||0, added: new Date().toISOString().slice(0,10) });
    });
    PH_STATE.modal = null; openPharmaSection(1);
  };
  r.readAsText(file);
};

function renderMedModal() {
  if (PH_STATE.modal === "import") {
    return `<div style="${phCard}background:#fef3c7;border-left-color:#134e4a;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><strong style="color:#134e4a;">Bulk Upload Medicines</strong><button type="button" onclick="PH_STATE.modal=null;openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Close</button></div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-bottom:8px;"><input id="csv-file" type="file" onchange="importMedCsv(event)" style="${phInp}"><button type="button" onclick="downloadMedTemplate()" style="${phBtn("#faf8f5","#134e4a")}">Sample CSV</button></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" onclick="PH_STATE.modal=null;openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Cancel</button></div>
    </div>`;
  }
  if (PH_STATE.modal === "dup") {
    const dq = (PH_STATE.dupQ || "").toLowerCase().trim();
    const map = {};
    PH_STATE.medicines.forEach((m, i) => { const k = (m.name || "").trim().toLowerCase().replace(/\s+/g, " "); (map[k] = map[k] || []).push({ ...m, i }); });
    const dups = Object.values(map).filter(g => g.length > 1).flat().filter(m => !dq || [m.name, m.maker].some(v => String(v || "").toLowerCase().includes(dq)));
    return `<div style="${phCard}background:#fef3c7;border-left-color:#78350f;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><strong style="color:#134e4a;">Same-Name Check</strong><button type="button" onclick="PH_STATE.modal=null;openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Close</button></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;"><select style="${phInp}"><option>Active Store</option></select><input value="${PH_STATE.dupQ}" oninput="PH_STATE.dupQ=this.value;openPharmaSection(1)" placeholder="Filter name or maker" style="${phInp}"></div>
      <div style="color:#78350f;font-size:12px;margin-bottom:8px;">Extra copies with the same medicine name are listed below. Removing duplicates hides extra entries without erasing history.</div>
      ${dups.length ? dups.map(d => `<div style="padding:6px 0;border-bottom:1px solid #fde68a;display:flex;justify-content:space-between;font-size:12px;color:#78350f;"><span><input type="checkbox" ${PH_STATE.dupSel.includes(d.i)?"checked":""} onchange="PH_STATE.dupSel=this.checked?[...new Set([...PH_STATE.dupSel,${d.i}])]:PH_STATE.dupSel.filter(x=>x!==${d.i})"> #${d.i+1} <b>${d.name}</b> · ${d.maker||"-"}</span><span>Stock ${d.stock||0} · MRP ${d.mrp||0}</span></div>`).join("") : `<div style="padding:10px;text-align:center;color:#78350f;font-size:13px;">No duplicate medicines found. Your list is clean.</div>`}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
        <button type="button" onclick="PH_STATE.dupSel=dups.filter(x=>!(Number(x.stock)>0)).map(x=>x.i);openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Select zero-stock copies</button>
        <div style="display:flex;gap:8px;"><button type="button" onclick="PH_STATE.modal=null;openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Close</button><button type="button" onclick="PH_STATE.medicines=PH_STATE.medicines.filter((_,i)=>!PH_STATE.dupSel.includes(i));PH_STATE.dupSel=[];openPharmaSection(1)" style="${phBtn("#78350f","#faf8f5")}">Remove Selected (${PH_STATE.dupSel.length})</button></div>
      </div>
    </div>`;
  }
  return "";
}

function renderMedicineListSubTab() {
  const all = phRows(), pages = Math.max(1, Math.ceil(all.length / PH_STATE.per));
  PH_STATE.page = Math.min(PH_STATE.page, pages);
  const start = (PH_STATE.page - 1) * PH_STATE.per, slice = all.slice(start, start + PH_STATE.per);
  return `${renderMedModal()}
    <div style="${phCard}">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:12px;">
        <div style="display:flex;gap:8px;align-items:center;"><span style="color:#78350f;font-size:12px;">Rows</span><select onchange="PH_STATE.per=+this.value;PH_STATE.page=1;openPharmaSection(1)" style="${phInp}width:auto;">${[10,25,50].map(n => `<option value="${n}" ${PH_STATE.per===n?"selected":""}>${n}</option>`).join("")}</select></div>
        <input value="${PH_STATE.q}" oninput="PH_STATE.q=this.value;PH_STATE.page=1;openPharmaSection(1)" placeholder="Search medicine, maker, form..." style="${phInp}max-width:260px;">
        <div style="display:flex;gap:8px;">
          <button type="button" onclick="PH_STATE.modal=PH_STATE.modal==='dup'?null:'dup';openPharmaSection(1)" style="${phBtn("#fef3c7","#78350f")}">Check Duplicates</button>
          <button type="button" onclick="exportMedCsv()" style="${phBtn("#faf8f5","#134e4a")}">Download CSV</button>
          <button type="button" onclick="PH_STATE.modal=PH_STATE.modal==='import'?null:'import';openPharmaSection(1)" style="${phBtn("#134e4a","#faf8f5")}">Upload CSV</button>
        </div>
      </div>
      ${slice.length ? slice.map(m => `<div style="padding:10px 12px;border:1px solid #fde68a;border-radius:8px;background:#fff;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div style="color:#134e4a;font-weight:700;font-size:14px;">#${m.idx+1} · ${m.name}</div>
          <div style="color:#78350f;font-size:12px;">Maker: <b>${m.maker||"-"}</b> · Qty: <b>${m.stock||0}</b> · Pack: <b>${m.pack||0}</b> · Case: <b>${m.caseQty||0}</b> · Added: <b>${m.added||"-"}</b></div>
        </div>
        <div style="text-align:right;">
          <div style="color:#78350f;font-weight:700;font-size:13px;">MRP ₹${m.mrp||0} · Sell ₹${m.sellRate||m.mrp||0}</div>
          <div style="margin-top:6px;display:flex;gap:6px;justify-content:flex-end;">
            <button type="button" onclick="const n=prompt('Edit medicine name',PH_STATE.medicines[${m.idx}].name);if(n!==null&&n.trim()){PH_STATE.medicines[${m.idx}].name=n.trim();openPharmaSection(1)}" style="${phBtn("#fef3c7","#78350f")}">Edit</button>
            <button type="button" onclick="PH_STATE.medicines.splice(${m.idx},1);openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Delete</button>
          </div>
        </div>
      </div>`).join("") : `<div style="padding:18px;text-align:center;color:#78350f;font-size:13px;">No matching medicines in list.</div>`}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;color:#78350f;font-size:12px;">
        <span>Showing ${all.length ? start + 1 : 0} to ${Math.min(start + PH_STATE.per, all.length)} of ${all.length}</span>
        <div style="display:flex;gap:6px;"><button type="button" onclick="PH_STATE.page=Math.max(1,PH_STATE.page-1);openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Prev</button><span>${PH_STATE.page}/${pages}</span><button type="button" onclick="PH_STATE.page=Math.min(${pages},PH_STATE.page+1);openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Next</button></div>
      </div>
    </div>`;
}
PH_STATE.batches = PH_STATE.batches || []; PH_STATE.bOpen = PH_STATE.bOpen || false;
PH_STATE.bQ = PH_STATE.bQ || ""; PH_STATE.bFrom = PH_STATE.bFrom || ""; PH_STATE.bTo = PH_STATE.bTo || "";
PH_STATE.bScope = PH_STATE.bScope || "All"; PH_STATE.bPer = PH_STATE.bPer || 10; PH_STATE.bPage = PH_STATE.bPage || 1;

window.saveBatchEntry = (e) => {
  e.preventDefault(); const f = e.target;
  PH_STATE.batches.unshift({ med: f.bMed.value.trim(), batch: f.bNo.value.trim(), exp: f.bExp.value, qty: +f.bQty.value || 0, mrp: +f.bMrp.value || 0, buy: +f.bBuy.value || 0, sell: +f.bSell.value || 0, added: new Date().toISOString().slice(0,10) });
  PH_STATE.bOpen = false; f.reset(); openPharmaSection(1);
};

function renderBatchExpirySubTab() {
  const q = PH_STATE.bQ.toLowerCase().trim(), now = new Date().toISOString().slice(0,10);
  const all = PH_STATE.batches.map((b, i) => ({ ...b, i })).filter(b => {
    const mOk = !q || [b.med, b.batch].some(v => String(v||"").toLowerCase().includes(q));
    const fOk = !PH_STATE.bFrom || (b.added && b.added >= PH_STATE.bFrom), tOk = !PH_STATE.bTo || (b.added && b.added <= PH_STATE.bTo);
    const sOk = PH_STATE.bScope === "All" || (PH_STATE.bScope === "Today" && b.added === now) || (PH_STATE.bScope === "Expired" && b.exp && b.exp < now);
    return mOk && fOk && tOk && sOk;
  });
  const pages = Math.max(1, Math.ceil(all.length / PH_STATE.bPer));
  PH_STATE.bPage = Math.min(PH_STATE.bPage, pages);
  const st = (PH_STATE.bPage - 1) * PH_STATE.bPer, list = all.slice(st, st + PH_STATE.bPer);

  return `
    ${PH_STATE.bOpen ? `<form onsubmit="saveBatchEntry(event)" style="${phCard}background:#fef3c7;border-left-color:#134e4a;">
      <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><strong style="color:#134e4a;">New Batch Entry</strong><button type="button" onclick="PH_STATE.bOpen=false;openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Close</button></div>
      <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:8px;margin-bottom:8px;">
        <input name="bMed" list="ph-med-opts" required placeholder="Medicine" style="${phInp}"><datalist id="ph-med-opts">${PH_STATE.medicines.map(m=>`<option value="${m.name}">`).join("")}</datalist>
        <input name="bNo" required placeholder="Batch Code" style="${phInp}"><input name="bExp" type="date" required style="${phInp}"><input name="bQty" type="number" placeholder="Stock Qty" style="${phInp}">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:8px;align-items:center;">
        <input name="bMrp" type="number" step="0.01" placeholder="MRP" style="${phInp}"><input name="bBuy" type="number" step="0.01" placeholder="Cost Rate" style="${phInp}"><input name="bSell" type="number" step="0.01" placeholder="Counter Rate" style="${phInp}">
        <button type="submit" style="${phBtn("#134e4a","#faf8f5")}">Save Batch</button>
      </div>
    </form>` : ""}
    <div style="${phCard}">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <input type="date" value="${PH_STATE.bFrom}" onchange="PH_STATE.bFrom=this.value;openPharmaSection(1)" style="${phInp}width:auto;">
          <input type="date" value="${PH_STATE.bTo}" onchange="PH_STATE.bTo=this.value;openPharmaSection(1)" style="${phInp}width:auto;">
          <select onchange="PH_STATE.bScope=this.value;openPharmaSection(1)" style="${phInp}width:auto;">${["All","Today","Expired"].map(o=>`<option ${PH_STATE.bScope===o?"selected":""}>${o}</option>`).join("")}</select>
          <button type="button" onclick="PH_STATE.bFrom='';PH_STATE.bTo='';PH_STATE.bScope='All';openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Filter</button>
        </div>
        <button type="button" onclick="PH_STATE.bOpen=!PH_STATE.bOpen;openPharmaSection(1)" style="${phBtn("#134e4a","#faf8f5")}">+ Add Batch</button>
      </div>
      <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:12px;">
        <select onchange="PH_STATE.bPer=+this.value;PH_STATE.bPage=1;openPharmaSection(1)" style="${phInp}width:auto;">${[10,25,50].map(n=>`<option value="${n}" ${PH_STATE.bPer===n?"selected":""}>${n} / page</option>`).join("")}</select>
        <input value="${PH_STATE.bQ}" oninput="PH_STATE.bQ=this.value;PH_STATE.bPage=1;openPharmaSection(1)" placeholder="Search medicine or batch..." style="${phInp}max-width:260px;">
      </div>
      ${list.length ? list.map(b => `<div style="padding:10px 12px;border:1px solid #fde68a;border-radius:8px;background:#fff;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div style="color:#134e4a;font-weight:700;font-size:14px;">Batch #${b.i+1} · ${b.med} (${b.batch})</div>
          <div style="color:#78350f;font-size:12px;">Expiry: <b>${b.exp||"-"}</b> · Qty: <b>${b.qty}</b> · Added: <b>${b.added}</b></div>
        </div>
        <div style="text-align:right;">
          <div style="color:#78350f;font-weight:700;font-size:13px;">MRP ₹${b.mrp} · Cost ₹${b.buy} · Sell ₹${b.sell}</div>
          <div style="margin-top:6px;display:flex;gap:6px;justify-content:flex-end;">
            <button type="button" onclick="const q=prompt('Edit stock qty',PH_STATE.batches[${b.i}].qty);if(q!==null){PH_STATE.batches[${b.i}].qty=+q||0;openPharmaSection(1)}" style="${phBtn("#fef3c7","#78350f")}">Edit</button>
            <button type="button" onclick="PH_STATE.batches.splice(${b.i},1);openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Remove</button>
          </div>
        </div>
      </div>`).join("") : `<div style="padding:18px;text-align:center;color:#78350f;font-size:13px;">No batch records found.</div>`}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;color:#78350f;font-size:12px;">
        <span>Showing ${all.length ? st+1 : 0} to ${Math.min(st+PH_STATE.bPer, all.length)} of ${all.length}</span>
        <div style="display:flex;gap:6px;"><button type="button" onclick="PH_STATE.bPage=Math.max(1,PH_STATE.bPage-1);openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Prev</button><span>${PH_STATE.bPage}/${pages}</span><button type="button" onclick="PH_STATE.bPage=Math.min(${pages},PH_STATE.bPage+1);openPharmaSection(1)" style="${phBtn("#faf8f5","#78350f")}">Next</button></div>
      </div>
    </div>`;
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

    if (idx === 0) {
    renderPharmaDashboard();
    return;
  }
  if (idx === 2) {
    renderCashBills();
  return;
  }
    if (idx === 3) {
    renderCounterBilling();
    return;
  }
   if (idx === 4) {
    renderRefunds();
    return;
  }
    if (idx === 5) {
    renderAbhaCards();
    return;
  }
    if (idx === 6) {
    renderBuyingMedicine();
    return;
  }
    if (idx === 7) {
    renderSettings();
    return;
  }
  if (idx !== 1) {
    stage.innerHTML = `<div style="${phCard}min-height:420px;"><h2 style="margin:0;color:#134e4a;font-size:18px;">${idx + 1}. ${PHARMA_SECTIONS[idx]}</h2></div>`;
    return;
  }
  const topTabs = `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">${PH_MED_TABS.map((t, i) => {
    const isSel = PH_STATE.medSubTab === i;
    return `<button type="button" onclick="PH_STATE.medSubTab=${i};openPharmaSection(1)" style="padding:8px 14px;border-radius:7px;font-weight:700;font-size:13px;cursor:pointer;border:1px solid ${isSel ? "#134e4a" : "#fde68a"};background:${isSel ? "#134e4a" : "#faf8f5"};color:${isSel ? "#faf8f5" : "#78350f"};">${t}</button>`;
  }).join("")}</div>`;

      const body = PH_STATE.medSubTab === 0
    ? renderNewMedicineSubTab()
    : PH_STATE.medSubTab === 1
      ? renderMedicineListSubTab()
      : renderBatchExpirySubTab();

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
const CB_STATE = {
  sub: 0,
  view: "all", // "all" | "daily" | "dues" | "ipd"
  period: "Today",
  fromDate: "",
  toDate: "",
  mode: "All",
  dueFilter: "All",
  ipdFilter: "All",
  advFilter: "Admitted",
  pageSize: 25,
  q: "",
  collectDueId: null,
  collectAdvId: null,
  previewBill: null,
  ledgerOpen: false,
  cashRows: [],
  dues: [],
  ipdBills: [],
  ipdAdv: []
};

const CB_MODES = ["Cash", "UPI", "Card", "Bank/Cheque", "Advance Wallet"];
const cbAct = (fn) => { fn(CB_STATE); renderCashBills(); };
const cbVal = (id) => (document.getElementById(id)?.value || "").trim();
const cbNum = (id) => Number(cbVal(id)) || 0;
const cbRs = (n) => `₹${(Number(n) || 0).toFixed(2)}`;
const cbStaff = () => {
  const u = window.currentUser || JSON.parse(sessionStorage.getItem("arvion_pharmacy_session") || "null");
  return u?.name || u?.email || "Staff";
};

function cbSyncBill(inv, cust, amt, mode, refNo, remarks, dateStr) {
  CB_STATE.cashRows.unshift({
    id: Date.now() + Math.floor(Math.random() * 99),
    date: dateStr || new Date().toISOString().slice(0, 10),
    inv,
    cust,
    mode,
    amt: Number(amt) || 0,
    refNo: refNo || "",
    remarks: remarks || "Counter Settlement",
    by: cbStaff(),
    status: "Active"
  });
}

function cbRecordEntry() {
  const amt = cbNum("cb-new-amt");
  if (amt <= 0) return;
  const inv = cbVal("cb-new-inv") || `INV-${Date.now().toString().slice(-4)}`;
  const cust = cbVal("cb-new-cust") || "Walk-in Patient";
  const mode = cbVal("cb-new-mode") || "Cash";
  const kind = cbVal("cb-new-kind") || "Paid";
  const dateStr = cbVal("cb-new-date") || new Date().toISOString().slice(0, 10);

  if (kind === "Due") {
    CB_STATE.dues.unshift({
      id: Date.now(),
      date: dateStr,
      inv,
      cust,
      category: cbVal("cb-new-cat") || "Retail",
      total: amt,
      paid: 0,
      due: amt
    });
  } else {
    cbSyncBill(inv, cust, amt, mode, cbVal("cb-new-ref"), cbVal("cb-new-rem"), dateStr);
  }
  renderCashBills();
}

function cbSaveDueCollection() {
  const id = CB_STATE.collectDueId;
  const it = CB_STATE.dues.find((r) => r.id === id);
  if (!it) return;
  const pay = Math.min(Math.max(0, cbNum("cb-pay-amt")), it.due);
  if (pay <= 0) return;
  const mode = cbVal("cb-pay-mode") || "Cash";
  const pDate = cbVal("cb-pay-date") || new Date().toISOString().slice(0, 10);
  const refNo = cbVal("cb-pay-ref");
  const remarks = cbVal("cb-pay-rem") || "Due Collection";

  it.paid += pay;
  it.due = Math.max(0, it.total - it.paid);
  cbSyncBill(it.inv, it.cust, pay, mode, refNo, remarks, pDate);
  CB_STATE.collectDueId = null;
  renderCashBills();
}

function cbAddIpdRecord() {
  const name = cbVal("cb-ipd-name") || "IPD Patient";
  const ipdNo = cbVal("cb-ipd-no") || `IPD-${Date.now().toString().slice(-3)}`;
  const advAmt = Math.max(0, cbNum("cb-ipd-adv"));
  const billAmt = Math.max(0, cbNum("cb-ipd-bill"));
  const now = new Date().toISOString().slice(0, 10);

  let advRow = CB_STATE.ipdAdv.find((a) => a.ipdNo === ipdNo);
  if (!advRow) {
    advRow = {
      id: Date.now(),
      patient: name,
      uhid: cbVal("cb-ipd-uhid") || "UHID-0",
      ipdNo,
      admitted: now,
      state: "Admitted",
      deposited: 0,
      used: 0,
      refunded: 0
    };
    CB_STATE.ipdAdv.unshift(advRow);
  }
  if (advAmt > 0) advRow.deposited += advAmt;

  if (billAmt > 0) {
    const usedNow = Math.min(Math.max(0, advRow.deposited - advRow.used - advRow.refunded), billAmt);
    const dueNow = Math.max(0, billAmt - usedNow);
    advRow.used += usedNow;
    CB_STATE.ipdBills.unshift({
      id: Date.now() + 1,
      date: now,
      inv: `IPB-${Date.now().toString().slice(-4)}`,
      patient: name,
      mobile: cbVal("cb-ipd-mob") || "-",
      uhid: advRow.uhid,
      ipdNo,
      admitted: advRow.admitted,
      advBal: Math.max(0, advRow.deposited - advRow.used - advRow.refunded),
      amount: billAmt,
      discount: 0,
      net: billAmt,
      paid: usedNow,
      advUsed: usedNow,
      due: dueNow,
      payMethod: usedNow > 0 ? `Advance ${cbRs(usedNow)}` : "Pending"
    });
  }
  renderCashBills();
}

function cbSaveAdvanceCollection() {
  const row = CB_STATE.ipdAdv.find((a) => a.id === CB_STATE.collectAdvId);
  if (!row) return;
  const amt = Math.max(0, cbNum("cb-adv-amt"));
  if (amt <= 0) return;
  const mode = cbVal("cb-adv-mode") || "Cash";
  const refNo = cbVal("cb-adv-ref");
  const dt = cbVal("cb-adv-date") || new Date().toISOString().slice(0, 10);
  const rem = cbVal("cb-adv-rem") || "IPD Advance Deposit";

  row.deposited += amt;
  cbSyncBill(row.ipdNo, row.patient, amt, mode, refNo, rem, dt);
  CB_STATE.collectAdvId = null;
  renderCashBills();
}
const SS_STATE = {
  subView: "all", // "all" | "sales" | "purchase" | "custRet" | "suppRet" | "doctor" | "expiry"
  period: "This Month",
  q: "",
  sales: [],
  purchases: [],
  custReturns: [],
  suppReturns: []
};

const ssAct = (fn) => { fn(SS_STATE); renderCashBills(); };

function ssAddSale() {
  const med = cbVal("ss-s-med"), batch = cbVal("ss-s-batch") || "B-01";
  const units = Math.max(0, cbNum("ss-s-units")), mrp = Math.max(0, cbNum("ss-s-mrp"));
  const cost = Math.max(0, cbNum("ss-s-cost")), disc = Math.max(0, cbNum("ss-s-disc"));
  const gstPct = Math.max(0, cbNum("ss-s-gst"));
  if (!med || units <= 0) return;
  const gross = units * mrp, net = Math.max(0, gross - disc);
  const taxable = gstPct > 0 ? net / (1 + gstPct / 100) : net;
  const gstAmt = Math.max(0, net - taxable);
  const profit = net - (units * cost);
  SS_STATE.sales.unshift({
    id: Date.now(), date: cbVal("ss-s-date") || new Date().toISOString().slice(0, 10),
    med, pack: cbVal("ss-s-pack") || "1", hsn: cbVal("ss-s-hsn") || "3004", batch,
    expiry: cbVal("ss-s-exp") || "12/2028", units, mrp, cost, disc, net, taxable, gstAmt, profit,
    doctor: cbVal("ss-s-doc") || "General OPD", customer: cbVal("ss-s-cust") || "Walk-in",
    billNo: cbVal("ss-s-bill") || `SL-${Date.now().toString().slice(-4)}`
  });
  renderCashBills();
}

function ssAddPurchase() {
  const med = cbVal("ss-p-med"), batch = cbVal("ss-p-batch") || "B-01";
  const qty = Math.max(0, cbNum("ss-p-qty")), rate = Math.max(0, cbNum("ss-p-rate"));
  const mrp = Math.max(rate, cbNum("ss-p-mrp")), gstPct = Math.max(0, cbNum("ss-p-gst"));
  if (!med || qty <= 0) return;
  const gross = qty * rate, gstAmt = gross * (gstPct / 100), total = gross + gstAmt;
  SS_STATE.purchases.unshift({
    id: Date.now(), date: cbVal("ss-p-date") || new Date().toISOString().slice(0, 10),
    med, batch, expiry: cbVal("ss-p-exp") || "06/2028", qty, rate, mrp, gstAmt, total,
    supplier: cbVal("ss-p-supp") || "Main Distributor", billNo: cbVal("ss-p-bill") || `PR-${Date.now().toString().slice(-4)}`
  });
  renderCashBills();
}

function ssAddReturn(kind) {
  const med = cbVal("ss-r-med"), batch = cbVal("ss-r-batch") || "B-01";
  const qty = Math.max(0, cbNum("ss-r-qty")), amt = Math.max(0, cbNum("ss-r-amt"));
  const gstAmt = Math.max(0, cbNum("ss-r-gst"));
  if (!med || qty <= 0) return;
  const row = {
    id: Date.now(), date: new Date().toISOString().slice(0, 10), med, batch, qty, amt, gstAmt,
    party: cbVal("ss-r-party") || (kind === "cust" ? "Patient" : "Distributor"),
    refNo: cbVal("ss-r-ref") || `${kind === "cust" ? "CR" : "SR"}-${Date.now().toString().slice(-4)}`
  };
  if (kind === "cust") SS_STATE.custReturns.unshift(row);
  else SS_STATE.suppReturns.unshift(row);
  renderCashBills();
}
const TX_STATE = {
  subView: "all", // "all" | "outward" | "inward" | "retTax" | "summary" | "monthly" | "hsn" | "audit"
  mode: "All",
  q: "",
  manualRows: []
};

const txAct = (fn) => { fn(TX_STATE); renderCashBills(); };

function txAddManual() {
  const kind = cbVal("tx-m-kind") || "Outward";
  const item = cbVal("tx-m-item");
  const qty = Math.max(0, cbNum("tx-m-qty"));
  const rate = Math.max(0, cbNum("tx-m-rate"));
  const disc = Math.max(0, cbNum("tx-m-disc"));
  const ratePct = Math.max(0, cbNum("tx-m-pct"));
  const supply = cbVal("tx-m-supply") || "Intra";
  if (!item || qty <= 0) return;

  const gross = qty * rate;
  const taxable = Math.max(0, gross - disc);
  const taxAmt = taxable * (ratePct / 100);
  const cgst = kind === "Outward" && supply === "Intra" ? taxAmt / 2 : 0;
  const sgst = kind === "Outward" && supply === "Intra" ? taxAmt / 2 : 0;
  const igst = kind === "Outward" && supply === "Inter" ? taxAmt : 0;

  TX_STATE.manualRows.unshift({
    id: Date.now(),
    date: cbVal("tx-m-date") || new Date().toISOString().slice(0, 10),
    docNo: cbVal("tx-m-doc") || `TX-${Date.now().toString().slice(-4)}`,
    party: cbVal("tx-m-party") || "Counter",
    gstin: cbVal("tx-m-gstin"),
    hsn: cbVal("tx-m-hsn"),
    item,
    qty,
    rate,
    gross,
    disc,
    taxable,
    ratePct,
    cgst,
    sgst,
    igst,
    taxAmt,
    total: taxable + taxAmt,
    mode: cbVal("tx-m-mode") || "Cash",
    status: cbVal("tx-m-status") || "Paid",
    kind
  });
  renderCashBills();
}


function renderCashBills() {
  const host = document.getElementById("pharma-stage") || document.body;
  const s = CB_STATE;
  const q = s.q.toLowerCase().trim();

  const inp = "padding:6px 8px;border-radius:6px;border:1px solid #d6d3d1;font-size:12px;background:#fff;color:#134e4a;";
  const btn = (bg, fg, extra = "") => `padding:5px 10px;border-radius:6px;border:0;background:${bg};color:${fg};font-size:12px;font-weight:600;cursor:pointer;${extra}`;

  const topTabs = ["1. Cash & Bills", "2. Sales & Stock", "3. Tax & GST"].map((t, i) =>
    `<button type="button" onclick="cbAct(x=>{x.sub=${i}})" style="padding:8px 14px;border-radius:8px;border:1px solid #134e4a;cursor:pointer;background:${s.sub===i?"#134e4a":"#faf8f5"};color:${s.sub===i?"#faf8f5":"#134e4a"};font-weight:700;font-size:13px">${t}</button>`
  ).join("");

  const viewSelect = `<select onchange="cbAct(x=>{x.view=this.value})" style="${inp}border-color:#134e4a;font-weight:600">
    <option value="all" ${s.view==="all"?"selected":""}>All Cash & Bills</option>
    <option value="daily" ${s.view==="daily"?"selected":""}>Daily Collection & Modes</option>
    <option value="dues" ${s.view==="dues"?"selected":""}>Pending Dues & Collect</option>
    <option value="ipd" ${s.view==="ipd"?"selected":""}>IPD Bills & Advances</option>
  </select>`;

  const headerBar = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${topTabs}</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      ${viewSelect}
      <input value="${s.q}" oninput="CB_STATE.q=this.value;renderCashBills()" placeholder="Search bill / patient / IPD..." style="${inp}border-color:#f59e0b;min-width:190px">
    </div>
  </div>`;
    if (s.sub === 1) {
    const ss = SS_STATE, sq = ss.q.toLowerCase().trim();
    const matchQ = (...vals) => !sq || vals.join(" ").toLowerCase().includes(sq);

    const fSales = ss.sales.filter(r => matchQ(r.med, r.batch, r.doctor, r.customer, r.billNo));
    const fPurch = ss.purchases.filter(r => matchQ(r.med, r.batch, r.supplier, r.billNo));
    const fCustR = ss.custReturns.filter(r => matchQ(r.med, r.batch, r.party, r.refNo));
    const fSuppR = ss.suppReturns.filter(r => matchQ(r.med, r.batch, r.party, r.refNo));

    // Connected stock & expiry map across Purchases + Sales + Returns
    const stockMap = new Map();
    const putStock = (med, batch, exp, supp, mrp, rate, dQty) => {
      const k = `${med}__${batch}`;
      const cur = stockMap.get(k) || { med, batch, exp, supp: supp || "-", mrp: mrp || 0, rate: rate || 0, qty: 0 };
      cur.qty += dQty;
      if (exp) cur.exp = exp;
      if (supp) cur.supp = supp;
      if (mrp) cur.mrp = mrp;
      if (rate) cur.rate = rate;
      stockMap.set(k, cur);
    };
    ss.purchases.forEach(p => putStock(p.med, p.batch, p.expiry, p.supplier, p.mrp, p.rate, p.qty));
    ss.sales.forEach(sl => putStock(sl.med, sl.batch, sl.expiry, "", sl.mrp, sl.cost, -sl.units));
    ss.custReturns.forEach(cr => putStock(cr.med, cr.batch, "", "", 0, 0, cr.qty));
    ss.suppReturns.forEach(sr => putStock(sr.med, sr.batch, "", "", 0, 0, -sr.qty));
    const stockList = [...stockMap.values()].filter(x => matchQ(x.med, x.batch, x.supp));

    // Doctor-wise aggregation from sales
    const docMap = new Map();
    fSales.forEach(r => {
      const d = docMap.get(r.doctor) || { doctor: r.doctor, bills: new Set(), units: 0, net: 0, profit: 0 };
      d.bills.add(r.billNo); d.units += r.units; d.net += r.net; d.profit += r.profit;
      docMap.set(r.doctor, d);
    });
    const docList = [...docMap.values()];

    const netSale = fSales.reduce((a, b) => a + b.net, 0);
    const unitsSold = fSales.reduce((a, b) => a + b.units, 0);
    const profitSum = fSales.reduce((a, b) => a + b.profit, 0);
    const gstSum = fSales.reduce((a, b) => a + b.gstAmt, 0) + fPurch.reduce((a, b) => a + b.gstAmt, 0);
    const purchSum = fPurch.reduce((a, b) => a + b.total, 0);
    const custRetSum = fCustR.reduce((a, b) => a + b.amt, 0);
    const suppRetSum = fSuppR.reduce((a, b) => a + b.amt, 0);
    const stockVal = stockList.reduce((a, b) => a + Math.max(0, b.qty) * b.rate, 0);

    const subOpts = [
      ["all", "All Sales & Stock"],
      ["sales", "Item Sales"],
      ["purchase", "Stock & Purchases"],
      ["custRet", "Patient Returns"],
      ["suppRet", "Supplier Returns"],
      ["doctor", "Doctor Sales"],
      ["expiry", "Expiry & Stock Watch"]
    ];

    const topBar = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${topTabs}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        ${subOpts.map(([k, l]) => `<button type="button" onclick="ssAct(x=>{x.subView='${k}'})" style="${btn(ss.subView===k?"#134e4a":"#fff", ss.subView===k?"#faf8f5":"#134e4a", "border:1px solid #134e4a")}">${l}</button>`).join("")}
        <input value="${ss.q}" oninput="SS_STATE.q=this.value;renderCashBills()" placeholder="Filter item / batch / doc..." style="${inp}border-color:#f59e0b;width:165px">
      </div>
    </div>`;

    const kpis = [
      [cbRs(netSale), "Net Item Sales", "#134e4a", "#faf8f5"],
      [`${unitsSold} units`, "Sold Qty", "#fef3c7", "#78350f"],
      [cbRs(profitSum), "Est. Margin", "#fde68a", "#78350f"],
      [cbRs(gstSum), "GST (Sale+Buy)", "#fff", "#134e4a"],
      [cbRs(purchSum), "Stock Bought", "#fef3c7", "#78350f"],
      [`${cbRs(custRetSum)} / ${cbRs(suppRetSum)}`, "Pat / Supp Return", "#fff", "#134e4a"],
      [cbRs(stockVal), "Live Stock Cost", "#fde68a", "#78350f"]
    ].map(([v, l, bg, fg]) => `<div style="flex:1;min-width:125px;background:${bg};color:${fg};padding:9px 11px;border-radius:10px;border:1px solid #f59e0b"><div style="font-size:16px;font-weight:700">${v}</div><div style="font-size:11px;opacity:.85">${l}</div></div>`).join("");

    const quickForms = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;margin-bottom:12px">
      <div style="background:#fff;padding:10px;border-radius:10px;border:1px solid #fde68a">
        <b style="font-size:12px;display:block;margin-bottom:6px">+ Record Item Sale (Updates Stock & Doctor)</b>
        <div style="display:flex;flex-wrap:wrap;gap:5px">
          <input id="ss-s-med" placeholder="Medicine" style="${inp}width:125px">
          <input id="ss-s-batch" placeholder="Batch" style="${inp}width:70px">
          <input id="ss-s-exp" placeholder="MM/YY" style="${inp}width:65px">
          <input id="ss-s-units" type="number" placeholder="Units" style="${inp}width:65px">
          <input id="ss-s-mrp" type="number" step="0.01" placeholder="MRP ₹" style="${inp}width:75px">
          <input id="ss-s-cost" type="number" step="0.01" placeholder="Cost ₹" style="${inp}width:75px">
          <input id="ss-s-disc" type="number" step="0.01" placeholder="Disc ₹" style="${inp}width:70px">
          <input id="ss-s-gst" type="number" step="0.1" placeholder="GST %" style="${inp}width:65px">
          <input id="ss-s-doc" placeholder="Doctor" style="${inp}width:110px">
          <input id="ss-s-cust" placeholder="Patient" style="${inp}width:105px">
          <button type="button" onclick="ssAddSale()" style="${btn("#134e4a","#faf8f5")}">Add Sale</button>
        </div>
      </div>
      <div style="background:#fff;padding:10px;border-radius:10px;border:1px solid #fde68a">
        <b style="font-size:12px;display:block;margin-bottom:6px">+ Add Stock Purchase & Returns</b>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">
          <input id="ss-p-med" placeholder="Medicine" style="${inp}width:115px">
          <input id="ss-p-batch" placeholder="Batch" style="${inp}width:65px">
          <input id="ss-p-exp" placeholder="MM/YY" style="${inp}width:65px">
          <input id="ss-p-qty" type="number" placeholder="Qty" style="${inp}width:60px">
          <input id="ss-p-rate" type="number" step="0.01" placeholder="Rate ₹" style="${inp}width:75px">
          <input id="ss-p-mrp" type="number" step="0.01" placeholder="MRP ₹" style="${inp}width:75px">
          <input id="ss-p-gst" type="number" step="0.1" placeholder="GST %" style="${inp}width:65px">
          <input id="ss-p-supp" placeholder="Supplier" style="${inp}width:100px">
          <button type="button" onclick="ssAddPurchase()" style="${btn("#134e4a","#faf8f5")}">+ Stock</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;border-top:1px dashed #fde68a;padding-top:6px">
          <input id="ss-r-med" placeholder="Return Med" style="${inp}width:110px">
          <input id="ss-r-batch" placeholder="Batch" style="${inp}width:65px">
          <input id="ss-r-qty" type="number" placeholder="Qty" style="${inp}width:58px">
          <input id="ss-r-amt" type="number" step="0.01" placeholder="Amt ₹" style="${inp}width:72px">
          <input id="ss-r-gst" type="number" step="0.01" placeholder="GST ₹" style="${inp}width:68px">
          <input id="ss-r-party" placeholder="Patient / Supp" style="${inp}width:100px">
          <button type="button" onclick="ssAddReturn('cust')" style="${btn("#fef3c7","#78350f","border:1px solid #f59e0b")}">Pat Return</button>
          <button type="button" onclick="ssAddReturn('supp')" style="${btn("#faf8f5","#134e4a","border:1px solid #134e4a")}">Supp Return</button>
        </div>
      </div>
    </div>`;

    const show = (k) => ss.subView === "all" || ss.subView === k;
    const cardWrap = (title, thead, rowsHtml, cols) => `<div style="background:#fff;padding:11px;border-radius:10px;border:1px solid #fde68a;margin-bottom:10px;overflow-x:auto">
      <b style="font-size:13px;display:block;margin-bottom:6px">${title}</b>
      <table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5">${thead}</tr></thead>
        <tbody>${rowsHtml || `<tr><td colspan="${cols}" style="text-align:center;color:#6b7280">No records yet</td></tr>`}</tbody>
      </table>
    </div>`;

    const salesBlock = show("sales") ? cardWrap(
      `Item-wise Sales (${fSales.length})`,
      "<th>Date</th><th>Medicine</th><th>Batch</th><th>Exp</th><th>Qty</th><th>MRP</th><th>Disc</th><th>Net</th><th>GST</th><th>Profit</th><th>Doctor</th>",
      fSales.map(r => `<tr style="border-top:1px solid #f3f4f6"><td>${r.date}</td><td><b>${r.med}</b></td><td>${r.batch}</td><td>${r.expiry}</td><td>${r.units}</td><td>${cbRs(r.mrp)}</td><td>${cbRs(r.disc)}</td><td><b>${cbRs(r.net)}</b></td><td>${cbRs(r.gstAmt)}</td><td>${cbRs(r.profit)}</td><td>${r.doctor}</td></tr>`).join(""),
      11
    ) : "";

    const purchBlock = show("purchase") ? cardWrap(
      `Stock & Purchase Log (${fPurch.length})`,
      "<th>Date</th><th>Medicine</th><th>Batch</th><th>Exp</th><th>Qty</th><th>Rate</th><th>MRP</th><th>GST</th><th>Total</th><th>Supplier</th>",
      fPurch.map(r => `<tr style="border-top:1px solid #f3f4f6"><td>${r.date}</td><td><b>${r.med}</b></td><td>${r.batch}</td><td>${r.expiry}</td><td>${r.qty}</td><td>${cbRs(r.rate)}</td><td>${cbRs(r.mrp)}</td><td>${cbRs(r.gstAmt)}</td><td><b>${cbRs(r.total)}</b></td><td>${r.supplier}</td></tr>`).join(""),
      10
    ) : "";

    const retRows = [
      ...fCustR.map(r => ({ ...r, kind: "Patient Return" })),
      ...fSuppR.map(r => ({ ...r, kind: "Supplier Return" }))
    ];
    const retBlock = (show("custRet") || show("suppRet")) ? cardWrap(
      `Patient & Supplier Returns (${retRows.length})`,
      "<th>Date</th><th>Type</th><th>Ref #</th><th>Medicine</th><th>Batch</th><th>Qty</th><th>GST</th><th>Amount</th><th>Party</th>",
      retRows.filter(r => (ss.subView !== "custRet" || r.kind === "Patient Return") && (ss.subView !== "suppRet" || r.kind === "Supplier Return"))
        .map(r => `<tr style="border-top:1px solid #f3f4f6;${r.kind === "Patient Return" ? "border-left:3px solid #16a34a;" : ""}"><td>${r.date}</td><td><b>${r.kind}</b></td><td>${r.refNo}</td><td>${r.med}</td><td>${r.batch}</td><td>${r.qty}</td><td>${cbRs(r.gstAmt)}</td><td><b>${cbRs(r.amt)}</b></td><td>${r.party}</td></tr>`).join(""),
      9
    ) : "";

    const docBlock = show("doctor") ? cardWrap(
      `Doctor-wise Prescription Sales (${docList.length})`,
      "<th>Doctor</th><th>Bills</th><th>Units Sold</th><th>Net Sales</th><th>Profit</th>",
      docList.map(d => `<tr style="border-top:1px solid #f3f4f6"><td><b>${d.doctor}</b></td><td>${d.bills.size}</td><td>${d.units}</td><td><b>${cbRs(d.net)}</b></td><td>${cbRs(d.profit)}</td></tr>`).join(""),
      5
    ) : "";

    const expiryBlock = show("expiry") ? cardWrap(
      `Live Batch Stock & Expiry Watch (${stockList.length})`,
      "<th>Medicine</th><th>Batch</th><th>Expiry</th><th>Supplier</th><th>Live Qty</th><th>Rate</th><th>MRP</th><th>Stock Value</th>",
      stockList.map(x => {
        const low = x.qty <= 5;
        return `<tr style="border-top:1px solid #f3f4f6;${low ? "background:#fef3c7;" : ""}"><td><b>${x.med}</b></td><td>${x.batch}</td><td>${x.exp}</td><td>${x.supp}</td><td><b>${x.qty}</b></td><td>${cbRs(x.rate)}</td><td>${cbRs(x.mrp)}</td><td>${cbRs(Math.max(0, x.qty) * x.rate)}</td></tr>`;
      }).join(""),
      8
    ) : "";

    host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">
      ${topBar}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${kpis}</div>
      ${quickForms}
      ${salesBlock}
      ${purchBlock}
      ${retBlock}
      ${docBlock}
      ${expiryBlock}
    </div>`;
    return;
  }
  if (s.sub === 2) {
    const tx = TX_STATE, tq = tx.q.toLowerCase().trim();
    const matchT = (...vals) => !tq || vals.join(" ").toLowerCase().includes(tq);
    const modeOk = (m) => tx.mode === "All" || !m || m === tx.mode;

    // Interconnected with SS_STATE (Sales, Purchases, Patient Returns) + manual tax entries
    const outRows = [
      ...SS_STATE.sales.map(r => {
        const tax = r.gstAmt || 0, half = tax / 2;
        return {
          id: `sl-${r.id}`, date: r.date, docNo: r.billNo, party: r.customer, gstin: "",
          hsn: r.hsn || "", item: r.med, qty: r.units, rate: r.mrp, gross: r.units * r.mrp,
          disc: r.disc || 0, taxable: r.taxable || r.net, ratePct: r.taxable ? (tax / r.taxable) * 100 : 0,
          cgst: half, sgst: half, igst: 0, taxAmt: tax, total: r.net, mode: s.mode === "All" ? "Cash" : s.mode, status: "Recorded"
        };
      }),
      ...tx.manualRows.filter(r => r.kind === "Outward")
    ].filter(r => modeOk(r.mode) && matchT(r.docNo, r.party, r.hsn, r.item, r.status));

    const inRows = [
      ...SS_STATE.purchases.map(r => ({
        id: `pr-${r.id}`, date: r.date, docNo: r.billNo, party: r.supplier, gstin: "",
        hsn: "", item: r.med, qty: r.qty, rate: r.rate, gross: r.qty * r.rate,
        disc: 0, taxable: Math.max(0, r.total - r.gstAmt), ratePct: (r.total - r.gstAmt) > 0 ? (r.gstAmt / (r.total - r.gstAmt)) * 100 : 0,
        cgst: 0, sgst: 0, igst: 0, taxAmt: r.gstAmt || 0, total: r.total, mode: "All", status: "Billed"
      })),
      ...tx.manualRows.filter(r => r.kind === "Inward")
    ].filter(r => matchT(r.docNo, r.party, r.gstin, r.hsn, r.item));

    const retTaxRows = [
      ...SS_STATE.custReturns.map(r => {
        const tax = r.gstAmt || 0, half = tax / 2, taxable = Math.max(0, r.amt - tax);
        return {
          id: `cr-${r.id}`, date: r.date, docNo: r.refNo, party: r.party, hsn: "",
          item: r.med, qty: r.qty, gross: r.amt, disc: 0, taxable, cgst: half, sgst: half, igst: 0, taxAmt: tax, total: r.amt
        };
      }),
      ...tx.manualRows.filter(r => r.kind === "Return")
    ].filter(r => matchT(r.docNo, r.party, r.hsn, r.item));

    const sumBy = (arr, fn) => arr.reduce((a, b) => a + (Number(fn(b)) || 0), 0);
    const outTaxable = sumBy(outRows, r => r.taxable);
    const cgstOut = sumBy(outRows, r => r.cgst);
    const sgstOut = sumBy(outRows, r => r.sgst);
    const igstOut = sumBy(outRows, r => r.igst);
    const outGstTotal = cgstOut + sgstOut + igstOut;
    const inItcTotal = sumBy(inRows, r => r.taxAmt);
    const retGstCredit = sumBy(retTaxRows, r => r.taxAmt);
    const outInvoiceSum = sumBy(outRows, r => r.total);

    // Rate-wise, Month-wise, and HSN-wise rollups
    const rateMap = new Map(), monthMap = new Map(), hsnMap = new Map();
    outRows.forEach(r => {
      const rk = `${(r.ratePct || 0).toFixed(1)}%`;
      const rm = rateMap.get(rk) || { rate: rk, lines: 0, gross: 0, disc: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, gst: 0, total: 0 };
      rm.lines += 1; rm.gross += r.gross; rm.disc += r.disc; rm.taxable += r.taxable;
      rm.cgst += r.cgst; rm.sgst += r.sgst; rm.igst += r.igst; rm.gst += r.taxAmt; rm.total += r.total;
      rateMap.set(rk, rm);

      const mk = (r.date || "").slice(0, 7) || "Current";
      const mm = monthMap.get(mk) || { month: mk, count: 0, gross: 0, disc: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, gst: 0, total: 0 };
      mm.count += 1; mm.gross += r.gross; mm.disc += r.disc; mm.taxable += r.taxable;
      mm.cgst += r.cgst; mm.sgst += r.sgst; mm.igst += r.igst; mm.gst += r.taxAmt; mm.total += r.total;
      monthMap.set(mk, mm);

      const hk = r.hsn || "Missing";
      const hm = hsnMap.get(hk) || { hsn: hk, item: r.item, qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, gst: 0, total: 0 };
      hm.qty += r.qty; hm.taxable += r.taxable; hm.cgst += r.cgst; hm.sgst += r.sgst; hm.igst += r.igst; hm.gst += r.taxAmt; hm.total += r.total;
      hsnMap.set(hk, hm);
    });

    const missingHsn = outRows.filter(r => !r.hsn);
    const missingGstin = inRows.filter(r => !r.gstin);

    const taxSubs = [
      ["all", "All Tax Views"],
      ["outward", "Sales Tax Log"],
      ["inward", "Purchase ITC"],
      ["retTax", "Return Tax"],
      ["summary", "Rate & Tax Summary"],
      ["monthly", "Month-wise Tax"],
      ["hsn", "HSN Rollup"],
      ["audit", "HSN & GSTIN Check"]
    ];

    const taxHeader = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${topTabs}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        ${taxSubs.map(([k, l]) => `<button type="button" onclick="txAct(x=>{x.subView='${k}'})" style="${btn(tx.subView===k?"#134e4a":"#fff", tx.subView===k?"#faf8f5":"#134e4a", "border:1px solid #134e4a")}">${l}</button>`).join("")}
        <select onchange="txAct(x=>{x.mode=this.value})" style="${inp}border-color:#134e4a">
          ${["All", ...CB_MODES].map(m => `<option ${tx.mode===m?"selected":""}>${m}</option>`).join("")}
        </select>
        <input value="${tx.q}" oninput="TX_STATE.q=this.value;renderCashBills()" placeholder="Search bill / HSN / party..." style="${inp}border-color:#f59e0b;width:165px">
      </div>
    </div>`;

    const taxKpis = [
      [cbRs(outTaxable), "Taxable Sales", "#134e4a", "#faf8f5"],
      [cbRs(cgstOut), "Central Tax", "#fef3c7", "#78350f"],
      [cbRs(sgstOut), "State Tax", "#fde68a", "#78350f"],
      [cbRs(igstOut), "Integrated Tax", "#fff", "#134e4a"],
      [cbRs(outGstTotal), "Total Sales Tax", "#fef3c7", "#78350f"],
      [cbRs(inItcTotal), "Purchase Tax Credit", "#fff", "#134e4a"],
      [cbRs(retGstCredit), "Return Tax Credit", "#dcfce7", "#166534"],
      [cbRs(outInvoiceSum), "Billed Value", "#fde68a", "#78350f"]
    ].map(([v, l, bg, fg]) => `<div style="flex:1;min-width:125px;background:${bg};color:${fg};padding:9px 11px;border-radius:10px;border:1px solid #f59e0b"><div style="font-size:15px;font-weight:700">${v}</div><div style="font-size:11px;opacity:.88">${l}</div></div>`).join("");

    const manualTaxForm = `<div style="background:#fff;padding:10px;border-radius:10px;border:1px solid #fde68a;margin-bottom:12px">
      <b style="font-size:12px;display:block;margin-bottom:6px">+ Add Direct Tax Entry (Auto-calculates Taxable & Tax Split)</b>
      <div style="display:flex;flex-wrap:wrap;gap:5px">
        <input id="tx-m-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
        <select id="tx-m-kind" style="${inp}"><option value="Outward">Sales Tax</option><option value="Inward">Purchase ITC</option><option value="Return">Return Tax</option></select>
        <input id="tx-m-doc" placeholder="Bill / Doc #" style="${inp}width:90px">
        <input id="tx-m-party" placeholder="Patient / Supplier" style="${inp}width:125px">
        <input id="tx-m-gstin" placeholder="Party GSTIN" style="${inp}width:110px">
        <input id="tx-m-hsn" placeholder="HSN" style="${inp}width:70px">
        <input id="tx-m-item" placeholder="Medicine / Item" style="${inp}width:125px">
        <input id="tx-m-qty" type="number" placeholder="Qty" style="${inp}width:60px">
        <input id="tx-m-rate" type="number" step="0.01" placeholder="Rate ₹" style="${inp}width:75px">
        <input id="tx-m-disc" type="number" step="0.01" placeholder="Disc ₹" style="${inp}width:70px">
        <input id="tx-m-pct" type="number" step="0.1" placeholder="Tax %" style="${inp}width:65px">
        <select id="tx-m-supply" style="${inp}"><option value="Intra">Local (CGST+SGST)</option><option value="Inter">Inter-state (IGST)</option></select>
        <select id="tx-m-mode" style="${inp}">${CB_MODES.map(m => `<option>${m}</option>`).join("")}</select>
        <select id="tx-m-status" style="${inp}"><option>Paid</option><option>Unpaid</option></select>
        <button type="button" onclick="txAddManual()" style="${btn("#134e4a","#faf8f5")}">+ Save Tax Line</button>
      </div>
    </div>`;

    const showT = (k) => tx.subView === "all" || tx.subView === k;
    const box = (title, thead, rowsHtml, cols, extraStyle = "") => `<div style="background:#fff;padding:11px;border-radius:10px;border:1px solid #fde68a;margin-bottom:10px;overflow-x:auto;${extraStyle}">
      <b style="font-size:13px;display:block;margin-bottom:6px">${title}</b>
      <table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5">${thead}</tr></thead>
        <tbody>${rowsHtml || `<tr><td colspan="${cols}" style="text-align:center;color:#6b7280">No tax records yet</td></tr>`}</tbody>
      </table>
    </div>`;

    const outBlock = showT("outward") ? box(
      `Sales Tax Register (${outRows.length})`,
      "<th>Date</th><th>Bill #</th><th>Party</th><th>HSN</th><th>Item</th><th>Qty</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total</th><th>Status</th>",
      outRows.map(r => `<tr style="border-top:1px solid #f3f4f6"><td>${r.date}</td><td><b>${r.docNo}</b></td><td>${r.party}</td><td>${r.hsn || "-"}</td><td>${r.item}</td><td>${r.qty}</td><td>${cbRs(r.taxable)}</td><td>${cbRs(r.cgst)}</td><td>${cbRs(r.sgst)}</td><td>${cbRs(r.igst)}</td><td><b>${cbRs(r.total)}</b></td><td>${r.status}</td></tr>`).join(""),
      12
    ) : "";

    const inBlock = showT("inward") ? box(
      `Purchase Tax Credit Register (${inRows.length})`,
      "<th>Date</th><th>Bill #</th><th>Supplier</th><th>GSTIN</th><th>HSN</th><th>Item</th><th>Qty</th><th>Taxable</th><th>Tax Credit</th><th>Invoice Val</th>",
      inRows.map(r => `<tr style="border-top:1px solid #f3f4f6"><td>${r.date}</td><td><b>${r.docNo}</b></td><td>${r.party}</td><td>${r.gstin || "-"}</td><td>${r.hsn || "-"}</td><td>${r.item}</td><td>${r.qty}</td><td>${cbRs(r.taxable)}</td><td><b>${cbRs(r.taxAmt)}</b></td><td><b>${cbRs(r.total)}</b></td></tr>`).join(""),
      10
    ) : "";

    const retBlock = showT("retTax") ? box(
      `Return Tax Adjustments (${retTaxRows.length})`,
      "<th>Date</th><th>Return #</th><th>Party</th><th>HSN</th><th>Item</th><th>Qty</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Return Val</th>",
      retTaxRows.map(r => `<tr style="border-top:1px solid #f3f4f6;border-left:3px solid #16a34a"><td>${r.date}</td><td><b>${r.docNo}</b></td><td>${r.party}</td><td>${r.hsn || "-"}</td><td>${r.item}</td><td>${r.qty}</td><td>${cbRs(r.taxable)}</td><td>${cbRs(r.cgst)}</td><td>${cbRs(r.sgst)}</td><td>${cbRs(r.igst)}</td><td><b>${cbRs(r.total)}</b></td></tr>`).join(""),
      11
    ) : "";

    const sumBlock = showT("summary") ? box(
      `Rate-wise Tax Summary (${rateMap.size})`,
      "<th>Slab</th><th>Lines</th><th>Gross</th><th>Discount</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total Tax</th><th>Invoice Val</th>",
      [...rateMap.values()].map(rm => `<tr style="border-top:1px solid #f3f4f6"><td><b>${rm.rate}</b></td><td>${rm.lines}</td><td>${cbRs(rm.gross)}</td><td>${cbRs(rm.disc)}</td><td>${cbRs(rm.taxable)}</td><td>${cbRs(rm.cgst)}</td><td>${cbRs(rm.sgst)}</td><td>${cbRs(rm.igst)}</td><td><b>${cbRs(rm.gst)}</b></td><td><b>${cbRs(rm.total)}</b></td></tr>`).join(""),
      10
    ) : "";

    const monthBlock = showT("monthly") ? box(
      `Monthly Tax Summary (${monthMap.size})`,
      "<th>Month</th><th>Entries</th><th>Gross</th><th>Discount</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total Tax</th><th>Invoice Val</th>",
      [...monthMap.values()].map(mm => `<tr style="border-top:1px solid #f3f4f6"><td><b>${mm.month}</b></td><td>${mm.count}</td><td>${cbRs(mm.gross)}</td><td>${cbRs(mm.disc)}</td><td>${cbRs(mm.taxable)}</td><td>${cbRs(mm.cgst)}</td><td>${cbRs(mm.sgst)}</td><td>${cbRs(mm.igst)}</td><td><b>${cbRs(mm.gst)}</b></td><td><b>${cbRs(mm.total)}</b></td></tr>`).join(""),
      10
    ) : "";

    const hsnBlock = showT("hsn") ? box(
      `HSN Summary (${hsnMap.size})`,
      "<th>HSN</th><th>Sample Item</th><th>Qty</th><th>Taxable</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total Tax</th><th>Invoice Val</th>",
      [...hsnMap.values()].map(hm => `<tr style="border-top:1px solid #f3f4f6"><td><b>${hm.hsn}</b></td><td>${hm.item}</td><td>${hm.qty}</td><td>${cbRs(hm.taxable)}</td><td>${cbRs(hm.cgst)}</td><td>${cbRs(hm.sgst)}</td><td>${cbRs(hm.igst)}</td><td><b>${cbRs(hm.gst)}</b></td><td><b>${cbRs(hm.total)}</b></td></tr>`).join(""),
      9
    ) : "";

    const auditBlock = showT("audit") ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;margin-bottom:10px">
      <div style="background:#fff;padding:11px;border-radius:10px;border:1px solid #fde68a">
        <b style="font-size:13px;display:block;margin-bottom:6px">Missing HSN in Sales (${missingHsn.length})</b>
        <div style="font-size:12px">${missingHsn.length ? missingHsn.map(x => `<div>• <b>${x.docNo}</b> — ${x.item} (${cbRs(x.total)})</div>`).join("") : `<span style="color:#166534">No missing HSN lines</span>`}</div>
      </div>
      <div style="background:#fff;padding:11px;border-radius:10px;border:1px solid #fde68a">
        <b style="font-size:13px;display:block;margin-bottom:6px">Missing Supplier GSTIN (${missingGstin.length})</b>
        <div style="font-size:12px">${missingGstin.length ? missingGstin.map(x => `<div>• <b>${x.docNo}</b> — ${x.party} (${cbRs(x.total)})</div>`).join("") : `<span style="color:#166534">All supplier entries have GSTIN</span>`}</div>
      </div>
    </div>` : "";

    host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">
      ${taxHeader}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${taxKpis}</div>
      ${manualTaxForm}
      ${outBlock}
      ${inBlock}
      ${retBlock}
      ${sumBlock}
      ${monthBlock}
      ${hsnBlock}
      ${auditBlock}
    </div>`;
    return;
  }

  if (s.sub !== 0) {
    host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">${headerBar}<div style="background:#fef3c7;color:#78350f;padding:12px;border-radius:8px;font-size:13px">Ready for next tab setup.</div></div>`;
    return;
  }


  const filterRow = `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;padding:8px 10px;background:#fff;border-radius:8px;border:1px solid #fde68a">
    <span style="font-size:12px;font-weight:700;color:#78350f">Date</span>
    <input type="date" value="${s.fromDate}" onchange="cbAct(x=>{x.fromDate=this.value})" style="${inp}">
    <input type="date" value="${s.toDate}" onchange="cbAct(x=>{x.toDate=this.value})" style="${inp}">
    <select onchange="cbAct(x=>{x.period=this.value})" style="${inp}">
      ${["Today", "7 Days", "1 Month", "All Time"].map((p) => `<option ${s.period===p?"selected":""}>${p}</option>`).join("")}
    </select>
    <select onchange="cbAct(x=>{x.mode=this.value})" style="${inp}">
      ${["All", ...CB_MODES].map((m) => `<option ${s.mode===m?"selected":""}>${m}</option>`).join("")}
    </select>
    <button type="button" onclick="window.print()" style="${btn("#faf8f5","#134e4a","border:1px solid #134e4a")}">Print</button>
    <span style="margin-left:auto;font-size:11px;color:#78350f">Operator: <b>${cbStaff()}</b></span>
  </div>`;

  const activeRows = s.cashRows.filter((r) => r.status === "Active");
  const refundedRows = s.cashRows.filter((r) => r.status !== "Active");
  const totalCollected = activeRows.filter((r) => s.mode === "All" || r.mode === s.mode).reduce((a, b) => a + b.amt, 0);
  const totalRefunded = refundedRows.reduce((a, b) => a + b.amt, 0);
  const netCollected = Math.max(0, totalCollected - totalRefunded);
  const uniqueBills = new Set(activeRows.map((r) => r.inv)).size;
  const dueTotal = s.dues.reduce((a, b) => a + b.due, 0);

  const kpiCards = [
    [cbRs(totalCollected), "Total Collected", "#134e4a", "#faf8f5"],
    [cbRs(totalRefunded), "Void / Refunded", "#fef3c7", "#78350f"],
    [cbRs(netCollected), "Net Collection", "#fde68a", "#78350f"],
    [`${activeRows.length} (${uniqueBills} bills)`, "Entries & Bills", "#fff", "#134e4a"],
    [`${cbRs(dueTotal)} (${s.dues.length} bills)`, "Balance Due", "#fef3c7", "#78350f"]
  ].map(([val, lbl, bg, fg]) => `<div style="flex:1;min-width:140px;background:${bg};color:${fg};padding:10px 12px;border-radius:10px;border:1px solid #f59e0b"><div style="font-size:17px;font-weight:700">${val}</div><div style="font-size:11px;opacity:.85;margin-top:2px">${lbl}</div></div>`).join("");

  const entryBox = `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px;padding:10px;background:#fff;border-radius:8px;border:1px solid #fde68a">
    <input id="cb-new-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
    <input id="cb-new-inv" placeholder="Bill #" style="${inp}width:90px">
    <input id="cb-new-cust" placeholder="Patient / Customer" style="${inp}width:150px">
    <select id="cb-new-kind" style="${inp}"><option value="Paid">Collected Entry</option><option value="Due">Pending Due Bill</option></select>
    <select id="cb-new-mode" style="${inp}">${CB_MODES.map((m) => `<option>${m}</option>`).join("")}</select>
    <input id="cb-new-amt" type="number" step="0.01" placeholder="₹ Amount" style="${inp}width:105px">
    <input id="cb-new-ref" placeholder="Txn / Ref" style="${inp}width:95px">
    <input id="cb-new-rem" placeholder="Remarks" style="${inp}width:110px">
    <button type="button" onclick="cbRecordEntry()" style="${btn("#134e4a","#faf8f5")}">+ Save Entry</button>
  </div>`;

  // Column 1 Block: Day Cash & Mode Matrix
  const modeMatrixCells = CB_MODES.map((m) => {
    const mRows = activeRows.filter((r) => r.mode === m);
    const sum = mRows.reduce((a, b) => a + b.amt, 0);
    return `<td>${cbRs(sum)} <span style="font-size:11px;color:#6b7280">(${mRows.length})</span></td>`;
  }).join("");

  const dailySection = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a;margin-bottom:12px;overflow-x:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b style="font-size:14px">Day Cash & Mode Breakdown</b>
      <span style="font-size:12px;color:#78350f">Mode Filter: ${s.mode}</span>
    </div>
    <table width="100%" cellpadding="6" style="border-collapse:collapse;font-size:12px">
      <thead><tr style="text-align:left;background:#faf8f5"><th>Date</th><th>Txns</th><th>Bills</th>${CB_MODES.map((m) => `<th>${m}</th>`).join("")}<th>Collected</th><th>Voided</th><th>Net</th></tr></thead>
      <tbody>
        <tr><td>${s.period}</td><td>${activeRows.length}</td><td>${uniqueBills}</td>${modeMatrixCells}<td><b>${cbRs(totalCollected)}</b></td><td>${cbRs(totalRefunded)}</td><td><b>${cbRs(netCollected)}</b></td></tr>
      </tbody>
    </table>
  </div>`;

  // Column 2 Block: Pending Dues (with green indicator for partial payment) + Balance Ledger Report + Collect Form
  const filteredDues = s.dues.filter((r) => {
    const matchQ = !q || `${r.inv} ${r.cust} ${r.category}`.toLowerCase().includes(q);
    const matchSt = s.dueFilter === "All"
      || (s.dueFilter === "Partial" && r.paid > 0 && r.due > 0)
      || (s.dueFilter === "Unpaid" && r.paid === 0 && r.due > 0)
      || (s.dueFilter === "Settled" && r.due === 0);
    return matchQ && matchSt;
  });

  const dueTarget = s.dues.find((r) => r.id === s.collectDueId);
  const collectPanel = dueTarget ? `<div style="margin-bottom:10px;padding:10px;border-radius:8px;background:#fef3c7;border:1px solid #f59e0b;color:#78350f">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b>Collect Payment — Bill #${dueTarget.inv} (${dueTarget.cust}) | Due: ${cbRs(dueTarget.due)}</b>
      <button type="button" onclick="cbAct(x=>{x.collectDueId=null})" style="${btn("#fff","#78350f")}">Close</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
      <select id="cb-pay-mode" style="${inp}">${CB_MODES.map((m) => `<option>${m}</option>`).join("")}</select>
      <input id="cb-pay-amt" type="number" step="0.01" value="${dueTarget.due}" style="${inp}width:105px">
      <input id="cb-pay-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
      <input id="cb-pay-ref" placeholder="Txn / UTR Ref" style="${inp}width:110px">
      <input id="cb-pay-rem" placeholder="Remarks" style="${inp}width:120px">
      <button type="button" onclick="cbSaveDueCollection()" style="${btn("#134e4a","#faf8f5")}">Save Payment</button>
    </div>
  </div>` : "";

  const dueRowsHtml = filteredDues.map((r) => {
    const isPartial = r.paid > 0 && r.due > 0;
    const isCleared = r.due === 0;
    const badge = isCleared
      ? `<span style="padding:2px 7px;border-radius:999px;background:#dcfce7;color:#166534;font-size:11px;font-weight:700">Settled</span>`
      : isPartial
        ? `<span style="padding:2px 7px;border-radius:999px;background:#dcfce7;color:#15803d;border-left:3px solid #16a34a;font-size:11px;font-weight:700">Partial</span>`
        : `<span style="padding:2px 7px;border-radius:999px;background:#fef3c7;color:#78350f;font-size:11px;font-weight:700">Unpaid</span>`;

    return `<tr style="border-top:1px solid #f3f4f6;${isPartial ? "border-left:3px solid #16a34a;" : ""}">
      <td>${r.date}</td><td><b>${r.inv}</b></td><td>${r.cust}</td><td>${r.category}</td>
      <td>${cbRs(r.total)}</td><td>${cbRs(r.paid)}</td><td><b>${cbRs(r.due)}</b></td>
      <td>${badge}</td>
      <td>${r.due > 0 ? `<button type="button" onclick="cbAct(x=>{x.collectDueId=${r.id}})" style="${btn("#134e4a","#faf8f5")}">Collect</button>` : "-"}</td>
    </tr>`;
  }).join("");

  const duesSection = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a;margin-bottom:12px;overflow-x:auto">
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b style="font-size:14px">Pending Dues & Receivables</b>
      <div style="display:flex;gap:6px;align-items:center">
        <select onchange="cbAct(x=>{x.dueFilter=this.value})" style="${inp}">
          ${["All", "Unpaid", "Partial", "Settled"].map((f) => `<option ${s.dueFilter===f?"selected":""}>${f}</option>`).join("")}
        </select>
        <button type="button" onclick="cbAct(x=>{x.ledgerOpen=!x.ledgerOpen})" style="${btn("#fef3c7","#78350f","border:1px solid #f59e0b")}">Balance Ledger Report</button>
      </div>
    </div>
    ${collectPanel}
    ${s.ledgerOpen ? `<div style="margin-bottom:8px;padding:8px;border-radius:8px;background:#faf8f5;border:1px solid #fde68a;font-size:12px"><b>Balance Ledger Summary:</b> Total Billed ${cbRs(s.dues.reduce((a,b)=>a+b.total,0))} | Collected ${cbRs(s.dues.reduce((a,b)=>a+b.paid,0))} | Open Due ${cbRs(dueTotal)}</div>` : ""}
    <table width="100%" cellpadding="6" style="border-collapse:collapse;font-size:12px">
      <thead><tr style="text-align:left;background:#faf8f5"><th>Date</th><th>Bill No</th><th>Patient/Cust</th><th>Type</th><th>Bill Amt</th><th>Paid</th><th>Due</th><th>State</th><th>Collect</th></tr></thead>
      <tbody>${dueRowsHtml || `<tr><td colspan="9" style="text-align:center;color:#6b7280">No due records yet</td></tr>`}</tbody>
    </table>
  </div>`;

  // Column 3 Block: IPD Bills & IPD Advance (with Collect Advance modal/panel)
  const advTotalDep = s.ipdAdv.reduce((a, b) => a + b.deposited, 0);
  const advTotalUsed = s.ipdAdv.reduce((a, b) => a + b.used, 0);
  const advTotalRef = s.ipdAdv.reduce((a, b) => a + b.refunded, 0);
  const advNetBal = Math.max(0, advTotalDep - advTotalUsed - advTotalRef);

  const ipdBillSum = s.ipdBills.reduce((a, b) => a + b.amount, 0);
  const ipdNetSum = s.ipdBills.reduce((a, b) => a + b.net, 0);
  const ipdPaidSum = s.ipdBills.reduce((a, b) => a + b.paid, 0);
  const ipdDueSum = s.ipdBills.reduce((a, b) => a + b.due, 0);

  const advTarget = s.ipdAdv.find((a) => a.id === s.collectAdvId);
  const advCollectPanel = advTarget ? `<div style="margin-bottom:10px;padding:10px;border-radius:8px;background:#fef3c7;border:1px solid #f59e0b;color:#78350f">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b>Collect Advance — ${advTarget.patient} (IPD: ${advTarget.ipdNo}) | Bal: ${cbRs(Math.max(0, advTarget.deposited - advTarget.used - advTarget.refunded))}</b>
      <button type="button" onclick="cbAct(x=>{x.collectAdvId=null})" style="${btn("#fff","#78350f")}">Close</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
      <input id="cb-adv-amt" type="number" step="0.01" placeholder="Amount (₹)" style="${inp}width:105px">
      <select id="cb-adv-mode" style="${inp}">${CB_MODES.map((m) => `<option>${m}</option>`).join("")}</select>
      <input id="cb-adv-ref" placeholder="Ref / Txn No" style="${inp}width:110px">
      <input id="cb-adv-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
      <input id="cb-adv-rem" placeholder="Remarks" style="${inp}width:110px">
      <button type="button" onclick="cbSaveAdvanceCollection()" style="${btn("#134e4a","#faf8f5")}">Save & Print Slip</button>
    </div>
  </div>` : "";

  const ipdAdvRowsHtml = s.ipdAdv
    .filter((a) => (s.advFilter === "All" || a.state === s.advFilter) && (!q || `${a.patient} ${a.ipdNo} ${a.uhid}`.toLowerCase().includes(q)))
    .map((a) => {
      const bal = Math.max(0, a.deposited - a.used - a.refunded);
      return `<tr style="border-top:1px solid #f3f4f6">
        <td><b>${a.patient}</b><div style="font-size:11px;color:#6b7280">${a.uhid} | ${a.ipdNo}</div></td>
        <td>${a.admitted}</td><td>${a.state}</td>
        <td>${cbRs(a.deposited)}</td><td>${cbRs(a.used)}</td><td>${cbRs(a.refunded)}</td><td><b>${cbRs(bal)}</b></td>
        <td>
          <button type="button" onclick="cbAct(x=>{x.collectAdvId=${a.id}})" style="${btn("#134e4a","#faf8f5")}">+ Collect</button>
          <button type="button" onclick="cbAct(x=>{x.previewBill={inv:a.ipdNo,cust:a.patient,amt:bal,mode:'Advance Balance',date:a.admitted,remarks:'IPD Advance Statement'}})" style="${btn("#faf8f5","#134e4a","border:1px solid #134e4a")}">Slip</button>
          <button type="button" onclick="cbAct(x=>{const it=x.ipdAdv.find(z=>z.id===${a.id});if(it){const b=Math.max(0,it.deposited-it.used-it.refunded);it.refunded+=b;}})" style="${btn("#fef3c7","#78350f")}">Refund</button>
        </td>
      </tr>`;
    }).join("");

  const ipdSection = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a;margin-bottom:12px;overflow-x:auto">
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b style="font-size:14px">IPD Bills & IPD Advance</b>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        <select onchange="cbAct(x=>{x.ipdFilter=this.value})" style="${inp}">
          ${["All", "Due", "Paid"].map((f) => `<option ${s.ipdFilter===f?"selected":""}>${f}</option>`).join("")}
        </select>
        <select onchange="cbAct(x=>{x.advFilter=this.value})" style="${inp}">
          ${["Admitted", "Discharged", "All"].map((f) => `<option ${s.advFilter===f?"selected":""}>${f}</option>`).join("")}
        </select>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding:8px;background:#faf8f5;border-radius:8px">
      <input id="cb-ipd-name" placeholder="Patient Name" style="${inp}width:130px">
      <input id="cb-ipd-uhid" placeholder="UHID" style="${inp}width:80px">
      <input id="cb-ipd-no" placeholder="IPD No" style="${inp}width:80px">
      <input id="cb-ipd-mob" placeholder="Mobile" style="${inp}width:95px">
      <input id="cb-ipd-adv" type="number" step="0.01" placeholder="Advance ₹" style="${inp}width:95px">
      <input id="cb-ipd-bill" type="number" step="0.01" placeholder="IPD Bill ₹" style="${inp}width:95px">
      <button type="button" onclick="cbAddIpdRecord()" style="${btn("#134e4a","#faf8f5")}">+ Add IPD</button>
    </div>
    ${advCollectPanel}
    <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:12px;margin-bottom:8px;color:#78350f">
      <span>IPD Bills: <b>${s.ipdBills.length}</b></span>
      <span>Bill Amt: <b>${cbRs(ipdBillSum)}</b></span>
      <span>Net: <b>${cbRs(ipdNetSum)}</b></span>
      <span>Paid: <b>${cbRs(ipdPaidSum)}</b></span>
      <span>Due: <b>${cbRs(ipdDueSum)}</b></span>
      <span>Refunded Adv: <b>${cbRs(advTotalRef)}</b></span>
      <span>Advance Bal: <b>${cbRs(advNetBal)}</b></span>
    </div>
    <table width="100%" cellpadding="6" style="border-collapse:collapse;font-size:12px">
      <thead><tr style="text-align:left;background:#faf8f5"><th>Patient</th><th>Admitted</th><th>Status</th><th>Deposited</th><th>Used</th><th>Refunded</th><th>Advance Bal</th><th>Actions</th></tr></thead>
      <tbody>${ipdAdvRowsHtml || `<tr><td colspan="8" style="text-align:center;color:#6b7280">No IPD advance records yet</td></tr>`}</tbody>
    </table>
  </div>`;

  // Payment History + View Bill + Void/Active Toggle
  const histRows = s.cashRows
    .filter((r) => (s.mode === "All" || r.mode === s.mode) && (!q || `${r.inv} ${r.cust} ${r.mode} ${r.refNo} ${r.remarks}`.toLowerCase().includes(q)))
    .slice(0, Number(s.pageSize) || 25)
    .map((r) => `<tr style="border-top:1px solid #f3f4f6">
      <td>${r.date}</td><td><b>${r.inv}</b></td><td>${r.cust}</td><td>${r.mode}</td>
      <td><b>${cbRs(r.amt)}</b></td><td>${r.refNo || "-"}</td><td>${r.remarks || "-"}</td>
      <td><span style="padding:2px 7px;border-radius:999px;background:${r.status==="Active"?"#dcfce7":"#fee2e2"};color:${r.status==="Active"?"#166534":"#991b1b"};font-size:11px;font-weight:700">${r.status}</span></td>
      <td>
        <button type="button" onclick="cbAct(x=>{const it=x.cashRows.find(z=>z.id===${r.id});if(it)it.status=it.status==='Active'?'Void':'Active'})" style="${btn("#fef3c7","#78350f")}">${r.status==="Active"?"Void":"Restore"}</button>
        <button type="button" onclick="cbAct(x=>{x.previewBill=${JSON.stringify(r).replace(/"/g,"&quot;")}})" style="${btn("#134e4a","#faf8f5")}">View Bill</button>
      </td>
    </tr>`).join("");

  const historySection = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a;overflow-x:auto">
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b style="font-size:14px">Payment History</b>
      <select onchange="cbAct(x=>{x.pageSize=Number(this.value)})" style="${inp}">
        ${[10, 25, 50, 100].map((n) => `<option value="${n}" ${Number(s.pageSize)===n?"selected":""}>Show ${n}</option>`).join("")}
      </select>
    </div>
    <table width="100%" cellpadding="6" style="border-collapse:collapse;font-size:12px">
      <thead><tr style="text-align:left;background:#faf8f5"><th>Date</th><th>Bill No</th><th>Patient/Cust</th><th>Mode</th><th>Amount</th><th>Txn Ref</th><th>Remarks</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>${histRows || `<tr><td colspan="9" style="text-align:center;color:#6b7280">No payment history yet</td></tr>`}</tbody>
    </table>
  </div>`;

  const billModal = s.previewBill ? `<div style="margin-top:12px;padding:12px;border-radius:10px;background:#fff;border:2px solid #134e4a">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <b>Bill / Receipt Details — ${s.previewBill.inv}</b>
      <button type="button" onclick="cbAct(x=>{x.previewBill=null})" style="${btn("#fef3c7","#78350f")}">Close</button>
    </div>
    <div style="font-size:12px;line-height:1.6">
      <div><b>Patient / Customer:</b> ${s.previewBill.cust}</div>
      <div><b>Date:</b> ${s.previewBill.date} | <b>Mode:</b> ${s.previewBill.mode}</div>
      <div><b>Amount:</b> ${cbRs(s.previewBill.amt)} | <b>Remarks:</b> ${s.previewBill.remarks || "-"}</div>
    </div>
  </div>` : "";

  const showDaily = s.view === "all" || s.view === "daily";
  const showDues = s.view === "all" || s.view === "dues";
  const showIpd = s.view === "all" || s.view === "ipd";

  // Flipped order from earlier request: Working Sections -> KPI Summaries -> Entry & History
  host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">
    ${headerBar}
    ${filterRow}
    ${showDaily ? dailySection : ""}
    ${showDues ? duesSection : ""}
    ${showIpd ? ipdSection : ""}
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0">${kpiCards}</div>
    ${entryBox}
    ${historySection}
    ${billModal}
  </div>`;
}
const CBILL_STATE = {
  tab: "sale", // "sale" | "history" | "rx"
  q: "",
  editBillId: null,
  bills: [],
  rxOrders: []
};

const cbillAct = (fn) => { fn(CBILL_STATE); renderCounterBilling(); };

function cbillSaveSale(fromRx = false) {
  const med = cbVal(fromRx ? "rx-med" : "cbill-med");
  const qty = Math.max(0, cbNum(fromRx ? "rx-qty" : "cbill-qty"));
  const rate = Math.max(0, cbNum(fromRx ? "rx-rate" : "cbill-rate"));
  const disc = Math.max(0, cbNum(fromRx ? "rx-disc" : "cbill-disc"));
  const gstPct = Math.max(0, cbNum(fromRx ? "rx-gst" : "cbill-gst"));
  if (!med || qty <= 0) return;

  const gross = qty * rate;
  const taxable = Math.max(0, gross - disc);
  const gstAmt = taxable * (gstPct / 100);
  const grandTotal = taxable + gstAmt;
  const billNo = cbVal(fromRx ? "rx-bill" : "cbill-bill") || `RXB-${Date.now().toString().slice(-4)}`;
  const patient = cbVal(fromRx ? "rx-pat" : "cbill-pat") || "Walk-in";
  const doctor = cbVal(fromRx ? "rx-doc" : "cbill-doc") || (fromRx ? "OPD Doctor" : "Direct Counter");
  const mode = cbVal(fromRx ? "rx-mode" : "cbill-mode") || "Cash";
  const batch = cbVal(fromRx ? "rx-batch" : "cbill-batch") || "B-01";
  const hsn = cbVal(fromRx ? "rx-hsn" : "cbill-hsn") || "3004";
  const now = new Date().toISOString().slice(0, 10);

  const rec = {
    id: Date.now(), date: now, billNo, patient,
    phone: cbVal("cbill-phone") || "-", doctor,
    rxRef: cbVal(fromRx ? "rx-ref" : "cbill-rx") || (fromRx ? `RX-${Date.now().toString().slice(-4)}` : "-"),
    abha: cbVal("cbill-abha") || "-", med, batch, hsn, qty, rate, disc, gstAmt, grandTotal,
    mode, by: cbStaff(), status: "Completed"
  };
  CBILL_STATE.bills.unshift(rec);

  if (fromRx) {
    CBILL_STATE.rxOrders.unshift({
      id: Date.now() + 1, patient, phone: cbVal("rx-phone") || "-",
      rxDate: cbVal("rx-date") || now, slot: cbVal("rx-slot") || "-",
      bookedOn: now, doctor, rxRef: rec.rxRef, med, qty, total: grandTotal, status: "Dispensed"
    });
  }

  // Connect to Cash & Bills History and Sales & Stock
  if (typeof CB_STATE !== "undefined") {
    cbSyncBill(billNo, patient, grandTotal, mode, rec.rxRef, `${med} x${qty} (${doctor})`, now);
  }
  if (typeof SS_STATE !== "undefined") {
    SS_STATE.sales.unshift({
      id: Date.now() + 2, date: now, med, pack: "1", hsn, batch, expiry: "12/2028",
      units: qty, mrp: rate, cost: rate * 0.75, disc, net: taxable, taxable, gstAmt,
      profit: taxable - (qty * rate * 0.75), doctor, customer: patient, billNo
    });
  }
  renderCounterBilling();
}

function cbillSaveEdit(id) {
  const it = CBILL_STATE.bills.find((r) => r.id === id);
  if (!it) return;
  it.patient = cbVal(`cbe-p-${id}`) || it.patient;
  it.doctor = cbVal(`cbe-d-${id}`) || it.doctor;
  it.grandTotal = Math.max(0, cbNum(`cbe-t-${id}`));
  it.mode = cbVal(`cbe-m-${id}`) || it.mode;
  it.status = cbVal(`cbe-s-${id}`) || it.status;
  CBILL_STATE.editBillId = null;
  renderCounterBilling();
}

function renderCounterBilling() {
  const host = document.getElementById("counter-billing-stage") || document.getElementById("pharma-stage") || document.body;
  const st = CBILL_STATE, q = st.q.toLowerCase().trim();
  const match = (...v) => !q || v.join(" ").toLowerCase().includes(q);

  const inp = "padding:6px 8px;border-radius:6px;border:1px solid #d6d3d1;font-size:12px;background:#fff;color:#134e4a;";
  const btn = (bg, fg, extra = "") => `padding:6px 11px;border-radius:6px;border:0;background:${bg};color:${fg};font-size:12px;font-weight:700;cursor:pointer;${extra}`;

  const subTabs = [
    ["sale", "1. Counter Sale"],
    ["history", "2. History"],
    ["rx", "3. Rx & Orders"]
  ].map(([k, lbl]) =>
    `<button type="button" onclick="cbillAct(x=>{x.tab='${k}';x.editBillId=null})" style="${btn(st.tab===k?"#134e4a":"#fff", st.tab===k?"#faf8f5":"#134e4a", "border:1px solid #134e4a")}">${lbl}</button>`
  ).join("");

  const topBar = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${subTabs}</div>
    <input value="${st.q}" oninput="CBILL_STATE.q=this.value;renderCounterBilling()" placeholder="Search bill / patient / doctor / Rx..." style="${inp}border-color:#f59e0b;min-width:210px">
  </div>`;

  const fBills = st.bills.filter((r) => match(r.billNo, r.patient, r.doctor, r.rxRef, r.med, r.abha, r.mode, r.status));
  const fRx = st.rxOrders.filter((r) => match(r.patient, r.phone, r.doctor, r.rxRef, r.med, r.status));
  const totalSales = fBills.filter((r) => r.status !== "Void").reduce((a, b) => a + b.grandTotal, 0);
  const totalDisc = fBills.filter((r) => r.status !== "Void").reduce((a, b) => a + b.disc, 0);

  let viewHtml = "";
  if (st.tab === "sale") {
    viewHtml = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <b style="font-size:13px;display:block;margin-bottom:8px">Counter Sale Billing</b>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
        <input id="cbill-bill" placeholder="Bill #" style="${inp}width:95px">
        <input id="cbill-pat" placeholder="Patient / Customer" style="${inp}width:145px">
        <input id="cbill-phone" placeholder="Mobile" style="${inp}width:105px">
        <input id="cbill-doc" placeholder="Prescribing Doctor" style="${inp}width:135px">
        <input id="cbill-rx" placeholder="Rx / Slip Ref" style="${inp}width:100px">
        <input id="cbill-abha" placeholder="ABHA / Health ID" style="${inp}width:125px">
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <input id="cbill-med" placeholder="Medicine Name" style="${inp}width:150px">
        <input id="cbill-batch" placeholder="Batch" style="${inp}width:75px">
        <input id="cbill-hsn" placeholder="HSN" style="${inp}width:70px">
        <input id="cbill-qty" type="number" placeholder="Qty" style="${inp}width:65px">
        <input id="cbill-rate" type="number" step="0.01" placeholder="Rate ₹" style="${inp}width:85px">
        <input id="cbill-disc" type="number" step="0.01" placeholder="Disc ₹" style="${inp}width:80px">
        <input id="cbill-gst" type="number" step="0.1" placeholder="GST %" style="${inp}width:70px">
        <select id="cbill-mode" style="${inp}">${CB_MODES.map((m) => `<option>${m}</option>`).join("")}</select>
        <button type="button" onclick="cbillSaveSale(false)" style="${btn("#134e4a","#faf8f5")}">Generate Counter Bill</button>
      </div>
    </div>`;
  } else if (st.tab === "history") {
    const rows = fBills.map((r) => st.editBillId === r.id
      ? `<tr style="border-top:1px solid #f3f4f6;background:#fef3c7">
          <td>${r.date}</td><td><b>${r.billNo}</b></td>
          <td><input id="cbe-p-${r.id}" value="${r.patient}" style="${inp}width:110px"></td>
          <td><input id="cbe-d-${r.id}" value="${r.doctor}" style="${inp}width:105px"></td>
          <td>${r.rxRef}</td><td>${cbRs(r.disc)}</td>
          <td><input id="cbe-t-${r.id}" type="number" step="0.01" value="${r.grandTotal}" style="${inp}width:85px"></td>
          <td><select id="cbe-m-${r.id}" style="${inp}">${CB_MODES.map((m) => `<option ${r.mode===m?"selected":""}>${m}</option>`).join("")}</select></td>
          <td>${r.by}</td><td>${r.abha}</td>
          <td><select id="cbe-s-${r.id}" style="${inp}"><option ${r.status==="Completed"?"selected":""}>Completed</option><option ${r.status==="Void"?"selected":""}>Void</option></select></td>
          <td><button type="button" onclick="cbillSaveEdit(${r.id})" style="${btn("#134e4a","#faf8f5")}">Save</button></td>
        </tr>`
      : `<tr style="border-top:1px solid #f3f4f6">
          <td>${r.date}</td><td><b>${r.billNo}</b></td><td>${r.patient}</td><td>${r.doctor}</td><td>${r.rxRef}</td>
          <td>${cbRs(r.disc)}</td><td><b>${cbRs(r.grandTotal)}</b></td><td>${r.mode}</td><td>${r.by}</td><td>${r.abha}</td>
          <td><span style="padding:2px 7px;border-radius:999px;background:${r.status==="Completed"?"#dcfce7":"#fee2e2"};color:${r.status==="Completed"?"#166534":"#991b1b"};font-size:11px;font-weight:700">${r.status}</span></td>
          <td>
            <button type="button" onclick="cbillAct(x=>{x.editBillId=${r.id}})" style="${btn("#fef3c7","#78350f")}">Edit</button>
            <button type="button" onclick="window.print()" style="${btn("#faf8f5","#134e4a","border:1px solid #134e4a")}">Print</button>
          </td>
        </tr>`
    ).join("");

    viewHtml = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a;overflow-x:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <b style="font-size:13px">Counter Billing History (${fBills.length})</b>
        <span style="font-size:12px;color:#78350f">Discount: <b>${cbRs(totalDisc)}</b> | Net Billed: <b>${cbRs(totalSales)}</b></span>
      </div>
      <table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>Date</th><th>Bill #</th><th>Patient</th><th>Doctor</th><th>Rx Ref</th><th>Disc</th><th>Total</th><th>Mode</th><th>Staff</th><th>Health ID</th><th>State</th><th>Action</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="12" style="text-align:center;color:#6b7280">No counter bills recorded yet</td></tr>`}</tbody>
      </table>
    </div>`;
  } else {
    const rxRows = fRx.map((r) => `<tr style="border-top:1px solid #f3f4f6">
      <td><b>${r.patient}</b></td><td>${r.phone}</td><td>${r.rxDate}</td><td>${r.slot}</td><td>${r.bookedOn}</td>
      <td>${r.doctor}</td><td>${r.rxRef}</td><td>${r.med} (${r.qty})</td><td><b>${cbRs(r.total)}</b></td>
      <td><span style="padding:2px 7px;border-radius:999px;background:#dcfce7;color:#166534;font-size:11px;font-weight:700">${r.status}</span></td>
      <td><button type="button" onclick="window.print()" style="${btn("#fef3c7","#78350f")}">Slip</button></td>
    </tr>`).join("");

    viewHtml = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <b style="font-size:13px;display:block;margin-bottom:8px">Rx & Orders — Prescription Dispensing</b>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding:8px;background:#faf8f5;border-radius:8px">
        <input id="rx-pat" placeholder="Patient Name" style="${inp}width:130px">
        <input id="rx-phone" placeholder="Phone" style="${inp}width:95px">
        <input id="rx-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
        <input id="rx-slot" placeholder="Slot / Time" style="${inp}width:90px">
        <input id="rx-doc" placeholder="Doctor" style="${inp}width:115px">
        <input id="rx-ref" placeholder="Rx Order #" style="${inp}width:95px">
        <input id="rx-med" placeholder="Medicine" style="${inp}width:125px">
        <input id="rx-qty" type="number" placeholder="Qty" style="${inp}width:60px">
        <input id="rx-rate" type="number" step="0.01" placeholder="Rate ₹" style="${inp}width:75px">
        <input id="rx-disc" type="number" step="0.01" placeholder="Disc ₹" style="${inp}width:70px">
        <input id="rx-gst" type="number" step="0.1" placeholder="GST %" style="${inp}width:65px">
        <select id="rx-mode" style="${inp}">${CB_MODES.map((m) => `<option>${m}</option>`).join("")}</select>
        <button type="button" onclick="cbillSaveSale(true)" style="${btn("#134e4a","#faf8f5")}">+ Dispense Rx</button>
      </div>
      <div style="overflow-x:auto">
        <table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
          <thead><tr style="text-align:left;background:#faf8f5"><th>Patient</th><th>Phone</th><th>Rx Date</th><th>Slot</th><th>Logged</th><th>Doctor</th><th>Rx #</th><th>Items</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${rxRows || `<tr><td colspan="11" style="text-align:center;color:#6b7280">No prescription orders yet</td></tr>`}</tbody>
        </table>
      </div>
    </div>`;
  }

  host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">
    ${topBar}
    ${viewHtml}
  </div>`;
}
const RF_STATE = {
  tab: "patient", // "patient" | "toSupplier" | "supplierList" | "history"
  q: "",
  editId: null,
  patientRefunds: [],
  supplierRefunds: []
};

const rfAct = (fn) => { fn(RF_STATE); renderRefunds(); };

function rfAddPatientRefund() {
  const med = cbVal("rf-p-med");
  const qty = Math.max(0, cbNum("rf-p-qty"));
  const rate = Math.max(0, cbNum("rf-p-rate"));
  const disc = Math.max(0, cbNum("rf-p-disc"));
  const gstPct = Math.max(0, cbNum("rf-p-gst"));
  if (!med || qty <= 0) return;

  const gross = qty * rate;
  const taxable = Math.max(0, gross - disc);
  const gstAmt = taxable * (gstPct / 100);
  const net = taxable + gstAmt;
  const refNo = cbVal("rf-p-ref") || `PRF-${Date.now().toString().slice(-4)}`;
  const patient = cbVal("rf-p-cust") || "Walk-in Patient";
  const billNo = cbVal("rf-p-bill") || "-";
  const batch = cbVal("rf-p-batch") || "B-01";
  const rDate = cbVal("rf-p-date") || new Date().toISOString().slice(0, 10);
  const mode = cbVal("rf-p-mode") || "Cash";

  RF_STATE.patientRefunds.unshift({
    id: Date.now(), refNo, date: rDate, patient,
    contact: cbVal("rf-p-mob") || "-", billNo,
    remarks: cbVal("rf-p-rem") || "Patient Refund",
    mode, med, batch, expiry: cbVal("rf-p-exp") || "-",
    pack: cbVal("rf-p-pack") || "1", qty, gstPct, gstAmt,
    mrp: Math.max(rate, cbNum("rf-p-mrp")), rate, disc, net,
    by: cbStaff(), status: "Active"
  });

  if (typeof SS_STATE !== "undefined") {
    SS_STATE.custReturns.unshift({
      id: Date.now() + 1, date: rDate, med, batch, qty, amt: net, gstAmt, party: patient, refNo
    });
  }
  if (typeof CB_STATE !== "undefined") {
    cbSyncBill(refNo, patient, -net, mode, billNo, `Refund: ${med} x${qty}`, rDate);
  }
  renderRefunds();
}

function rfAddSupplierRefund() {
  const med = cbVal("rf-s-med");
  const qty = Math.max(0, cbNum("rf-s-qty"));
  const rate = Math.max(0, cbNum("rf-s-rate"));
  const gstPct = Math.max(0, cbNum("rf-s-gst"));
  if (!med || qty <= 0) return;

  const amt = qty * rate * (1 + gstPct / 100);
  const gstAmt = Math.max(0, amt - (qty * rate));
  const refNo = cbVal("rf-s-ref") || `SRF-${Date.now().toString().slice(-4)}`;
  const supplier = cbVal("rf-s-supp") || "Supplier";
  const batch = cbVal("rf-s-batch") || "B-01";
  const rDate = cbVal("rf-s-date") || new Date().toISOString().slice(0, 10);

  RF_STATE.supplierRefunds.unshift({
    id: Date.now(), refNo, date: rDate, supplier,
    phone: cbVal("rf-s-mob") || "-",
    voucherType: cbVal("rf-s-vtype") || "Credit",
    billType: cbVal("rf-s-btype") || "Standard",
    remarks: cbVal("rf-s-rem") || "Stock Refund",
    med, batch, expiry: cbVal("rf-s-exp") || "-",
    boughtQty: cbNum("rf-s-bqty"), availQty: cbNum("rf-s-aqty"),
    mrp: Math.max(rate, cbNum("rf-s-mrp")), rate,
    billRef: cbVal("rf-s-bref") || "-", qty, amt, gstAmt, status: "Completed"
  });

  if (typeof SS_STATE !== "undefined") {
    SS_STATE.suppReturns.unshift({
      id: Date.now() + 1, date: rDate, med, batch, qty, amt, gstAmt, party: supplier, refNo
    });
  }
  renderRefunds();
}

function rfSaveEdit(listKey, id) {
  const row = RF_STATE[listKey].find((x) => x.id === id);
  if (!row) return;
  row.remarks = cbVal(`rfe-rem-${id}`) || row.remarks;
  row.status = cbVal(`rfe-st-${id}`) || row.status;
  if (listKey === "patientRefunds") {
    row.patient = cbVal(`rfe-p-${id}`) || row.patient;
    row.net = Math.max(0, cbNum(`rfe-n-${id}`));
  } else {
    row.supplier = cbVal(`rfe-s-${id}`) || row.supplier;
    row.amt = Math.max(0, cbNum(`rfe-a-${id}`));
  }
  RF_STATE.editId = null;
  renderRefunds();
}

function renderRefunds() {
  const host = document.getElementById("pharma-stage") || document.body;
  const rf = RF_STATE, q = rf.q.toLowerCase().trim();
  const match = (...v) => !q || v.join(" ").toLowerCase().includes(q);

  const inp = "padding:6px 8px;border-radius:6px;border:1px solid #d6d3d1;font-size:12px;background:#fff;color:#134e4a;";
  const btn = (bg, fg, extra = "") => `padding:6px 11px;border-radius:6px;border:0;background:${bg};color:${fg};font-size:12px;font-weight:700;cursor:pointer;${extra}`;

  const tabs = [
    ["patient", "1. Patient Refund"],
    ["toSupplier", "2. Refund to Supplier"],
    ["supplierList", "3. Supplier Refunds"],
    ["history", "4. History"]
  ].map(([k, lbl]) =>
    `<button type="button" onclick="rfAct(x=>{x.tab='${k}';x.editId=null})" style="${btn(rf.tab===k?"#134e4a":"#fff", rf.tab===k?"#faf8f5":"#134e4a", "border:1px solid #134e4a")}">${lbl}</button>`
  ).join("");

  const topBar = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${tabs}</div>
    <input value="${rf.q}" oninput="RF_STATE.q=this.value;renderRefunds()" placeholder="Search ref / party / item / batch..." style="${inp}border-color:#f59e0b;min-width:205px">
  </div>`;

  const fPat = rf.patientRefunds.filter((r) => match(r.refNo, r.patient, r.contact, r.billNo, r.med, r.batch, r.remarks, r.status));
  const fSup = rf.supplierRefunds.filter((r) => match(r.refNo, r.supplier, r.phone, r.billRef, r.med, r.batch, r.remarks, r.status));
  const patSum = fPat.filter((r) => r.status !== "Void").reduce((a, b) => a + b.net, 0);
  const supSum = fSup.filter((r) => r.status !== "Void").reduce((a, b) => a + b.amt, 0);

  let bodyHtml = "";
  if (rf.tab === "patient") {
    bodyHtml = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <b style="font-size:13px;display:block;margin-bottom:8px">New Patient Refund Entry</b>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
        <input id="rf-p-cust" placeholder="Patient Name" style="${inp}width:140px">
        <input id="rf-p-mob" placeholder="Mobile / Address" style="${inp}width:125px">
        <input id="rf-p-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
        <input id="rf-p-bill" placeholder="Bill #" style="${inp}width:85px">
        <input id="rf-p-ref" placeholder="Refund #" style="${inp}width:95px">
        <input id="rf-p-rem" placeholder="Remarks" style="${inp}width:125px">
        <select id="rf-p-mode" style="${inp}">${CB_MODES.map((m) => `<option>${m}</option>`).join("")}</select>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <input id="rf-p-med" placeholder="Medicine / Item" style="${inp}width:145px">
        <input id="rf-p-batch" placeholder="Batch" style="${inp}width:72px">
        <input id="rf-p-exp" placeholder="Expiry" style="${inp}width:70px">
        <input id="rf-p-pack" placeholder="Pack" style="${inp}width:58px">
        <input id="rf-p-qty" type="number" placeholder="Refund Qty" style="${inp}width:82px">
        <input id="rf-p-mrp" type="number" step="0.01" placeholder="MRP ₹" style="${inp}width:75px">
        <input id="rf-p-rate" type="number" step="0.01" placeholder="Rate ₹" style="${inp}width:78px">
        <input id="rf-p-disc" type="number" step="0.01" placeholder="Disc ₹" style="${inp}width:72px">
        <input id="rf-p-gst" type="number" step="0.1" placeholder="GST %" style="${inp}width:68px">
        <button type="button" onclick="rfAddPatientRefund()" style="${btn("#134e4a","#faf8f5")}">Save Refund</button>
      </div>
    </div>`;
  } else if (rf.tab === "toSupplier") {
    bodyHtml = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <b style="font-size:13px;display:block;margin-bottom:8px">Refund Stock to Supplier</b>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
        <input id="rf-s-ref" placeholder="Refund #" style="${inp}width:95px">
        <input id="rf-s-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
        <input id="rf-s-supp" placeholder="Supplier Name" style="${inp}width:140px">
        <input id="rf-s-mob" placeholder="Supplier Mobile" style="${inp}width:115px">
        <select id="rf-s-vtype" style="${inp}"><option>Credit</option><option>Cash</option><option>Regular</option></select>
        <select id="rf-s-btype" style="${inp}"><option>Standard</option><option>Tax Bill</option><option>Non-Tax</option></select>
        <input id="rf-s-rem" placeholder="Remark" style="${inp}width:130px">
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <input id="rf-s-med" placeholder="Medicine" style="${inp}width:135px">
        <input id="rf-s-batch" placeholder="Batch" style="${inp}width:70px">
        <input id="rf-s-exp" placeholder="Expiry" style="${inp}width:70px">
        <input id="rf-s-bqty" type="number" placeholder="Bought" style="${inp}width:72px">
        <input id="rf-s-aqty" type="number" placeholder="Avail" style="${inp}width:68px">
        <input id="rf-s-mrp" type="number" step="0.01" placeholder="MRP ₹" style="${inp}width:72px">
        <input id="rf-s-rate" type="number" step="0.01" placeholder="Rate ₹" style="${inp}width:75px">
        <input id="rf-s-gst" type="number" step="0.1" placeholder="GST %" style="${inp}width:65px">
        <input id="rf-s-bref" placeholder="Bill / Date" style="${inp}width:95px">
        <input id="rf-s-qty" type="number" placeholder="Refund Qty" style="${inp}width:82px">
        <button type="button" onclick="rfAddSupplierRefund()" style="${btn("#134e4a","#faf8f5")}">Save Supplier Refund</button>
      </div>
    </div>`;
  } else if (rf.tab === "supplierList") {
    const supRows = fSup.map((r) => rf.editId === r.id
      ? `<tr style="border-top:1px solid #f3f4f6;background:#fef3c7">
          <td><b>${r.refNo}</b></td><td>${r.date}</td>
          <td><input id="rfe-s-${r.id}" value="${r.supplier}" style="${inp}width:110px"></td>
          <td>${r.phone}</td><td>${r.billRef}</td><td>${r.voucherType}</td><td>${r.billType}</td><td>${r.qty}</td>
          <td><input id="rfe-a-${r.id}" type="number" step="0.01" value="${r.amt}" style="${inp}width:80px"></td>
          <td><input id="rfe-rem-${r.id}" value="${r.remarks}" style="${inp}width:95px"></td>
          <td><select id="rfe-st-${r.id}" style="${inp}"><option ${r.status==="Completed"?"selected":""}>Completed</option><option ${r.status==="Void"?"selected":""}>Void</option></select></td>
          <td><button type="button" onclick="rfSaveEdit('supplierRefunds',${r.id})" style="${btn("#134e4a","#faf8f5")}">Save</button></td>
        </tr>`
      : `<tr style="border-top:1px solid #f3f4f6">
          <td><b>${r.refNo}</b></td><td>${r.date}</td><td>${r.supplier}</td><td>${r.phone}</td><td>${r.billRef}</td>
          <td>${r.voucherType}</td><td>${r.billType}</td><td>${r.qty}</td><td><b>${cbRs(r.amt)}</b></td><td>${r.remarks}</td>
          <td><span style="padding:2px 7px;border-radius:999px;background:#dcfce7;color:#166534;font-size:11px;font-weight:700">${r.status}</span></td>
          <td>
            <button type="button" onclick="rfAct(x=>{x.editId=${r.id}})" style="${btn("#fef3c7","#78350f")}">Edit</button>
            <button type="button" onclick="window.print()" style="${btn("#faf8f5","#134e4a","border:1px solid #134e4a")}">Print</button>
          </td>
        </tr>`
    ).join("");

    bodyHtml = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a;overflow-x:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <b style="font-size:13px">Supplier Refunds (${fSup.length})</b>
        <span style="font-size:12px;color:#78350f">Total: <b>${cbRs(supSum)}</b></span>
      </div>
      <table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>Refund #</th><th>Date</th><th>Supplier</th><th>Mobile</th><th>Bill Ref</th><th>Voucher</th><th>Bill Type</th><th>Qty</th><th>Amount</th><th>Remark</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${supRows || `<tr><td colspan="12" style="text-align:center;color:#6b7280">No supplier refunds yet</td></tr>`}</tbody>
      </table>
    </div>`;
  } else {
    const histRows = fPat.map((r) => rf.editId === r.id
      ? `<tr style="border-top:1px solid #f3f4f6;background:#fef3c7">
          <td><b>${r.refNo}</b></td><td>${r.date}</td>
          <td><input id="rfe-p-${r.id}" value="${r.patient}" style="${inp}width:110px"></td>
          <td>${r.billNo}</td><td>${r.med} (${r.qty})</td><td>${cbRs(r.disc)}</td>
          <td><input id="rfe-n-${r.id}" type="number" step="0.01" value="${r.net}" style="${inp}width:80px"></td>
          <td>${r.mode}</td><td>${r.by}</td>
          <td><input id="rfe-rem-${r.id}" value="${r.remarks}" style="${inp}width:95px"></td>
          <td><select id="rfe-st-${r.id}" style="${inp}"><option ${r.status==="Active"?"selected":""}>Active</option><option ${r.status==="Void"?"selected":""}>Void</option></select></td>
          <td><button type="button" onclick="rfSaveEdit('patientRefunds',${r.id})" style="${btn("#134e4a","#faf8f5")}">Save</button></td>
        </tr>`
      : `<tr style="border-top:1px solid #f3f4f6">
          <td><b>${r.refNo}</b></td><td>${r.date}</td><td>${r.patient}</td><td>${r.billNo}</td><td>${r.med} (${r.qty})</td>
          <td>${cbRs(r.disc)}</td><td><b>${cbRs(r.net)}</b></td><td>${r.mode}</td><td>${r.by}</td><td>${r.remarks}</td>
          <td><span style="padding:2px 7px;border-radius:999px;background:${r.status==="Active"?"#dcfce7":"#fee2e2"};color:${r.status==="Active"?"#166534":"#991b1b"};font-size:11px;font-weight:700">${r.status}</span></td>
          <td>
            <button type="button" onclick="rfAct(x=>{x.editId=${r.id}})" style="${btn("#fef3c7","#78350f")}">Edit</button>
            <button type="button" onclick="window.print()" style="${btn("#faf8f5","#134e4a","border:1px solid #134e4a")}">Print</button>
          </td>
        </tr>`
    ).join("");

    bodyHtml = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a;overflow-x:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <b style="font-size:13px">Refund History (${fPat.length})</b>
        <span style="font-size:12px;color:#78350f">Total Refunded: <b>${cbRs(patSum)}</b></span>
      </div>
      <table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>Refund #</th><th>Date</th><th>Patient</th><th>Bill #</th><th>Item</th><th>Disc</th><th>Net</th><th>Mode</th><th>Staff</th><th>Remark</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${histRows || `<tr><td colspan="12" style="text-align:center;color:#6b7280">No patient refunds recorded yet</td></tr>`}</tbody>
      </table>
    </div>`;
  }

  host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">
    ${topBar}
    ${bodyHtml}
  </div>`;
}
const AB_STATE = { tab: "reg", q: "", editId: null, patients: [], facilities: [] };
const abAct = (fn) => { fn(AB_STATE); renderAbhaCards(); };
const abV = (id) => (document.getElementById(id)?.value || "").trim();

function abAddPatient() {
  const name = abV("ab-p-name");
  if (!name) return;
  AB_STATE.patients.unshift({
    id: Date.now(),
    code: abV("ab-p-code") || `PT-${Date.now().toString().slice(-4)}`,
    name,
    mobile: abV("ab-p-mob") || "-",
    gender: abV("ab-p-gen") || "-",
    abhaId: abV("ab-p-abha") || "-",
    healthNo: abV("ab-p-hno") || "-",
    date: abV("ab-p-date") || new Date().toISOString().slice(0, 10)
  });
  renderAbhaCards();
}

function abAddFacility() {
  const facilityName = abV("ab-f-name");
  if (!facilityName) return;
  AB_STATE.facilities.unshift({
    id: Date.now(),
    facilityName,
    facilityId: abV("ab-f-fid") || "-",
    code: abV("ab-f-code") || "-",
    serviceType: abV("ab-f-type") || "OPD / Pharmacy",
    status: abV("ab-f-st") || "Active",
    qrNote: abV("ab-f-qr") || "Ready",
    date: abV("ab-f-date") || new Date().toISOString().slice(0, 10)
  });
  renderAbhaCards();
}

function abSaveEdit(key, id) {
  const row = AB_STATE[key].find((x) => x.id === id);
  if (!row) return;
  if (key === "patients") {
    row.name = abV(`abe-n-${id}`) || row.name;
    row.abhaId = abV(`abe-a-${id}`) || row.abhaId;
    row.healthNo = abV(`abe-h-${id}`) || row.healthNo;
  } else {
    row.facilityName = abV(`abf-n-${id}`) || row.facilityName;
    row.serviceType = abV(`abf-t-${id}`) || row.serviceType;
    row.status = abV(`abf-s-${id}`) || row.status;
  }
  AB_STATE.editId = null;
  renderAbhaCards();
}

function renderAbhaCards() {
  const host = document.getElementById("pharma-stage") || document.body;
  const s = AB_STATE, q = s.q.toLowerCase();
  const hit = (...v) => !q || v.join(" ").toLowerCase().includes(q);
  const inp = "padding:6px 8px;border-radius:6px;border:1px solid #d6d3d1;font-size:12px;background:#fff;color:#134e4a;";
  const btn = (bg, fg, br = "0") => `padding:6px 11px;border-radius:6px;border:${br};background:${bg};color:${fg};font-size:12px;font-weight:700;cursor:pointer;`;

  const tabs = [["reg", "1. Patient Register"], ["abdm", "2. ABDM"]].map(([k, l]) =>
    `<button type="button" onclick="abAct(x=>{x.tab='${k}';x.editId=null})" style="${btn(s.tab===k?"#134e4a":"#fff", s.tab===k?"#faf8f5":"#134e4a", "1px solid #134e4a")}">${l}</button>`
  ).join("");

  const topBar = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
    <div style="display:flex;gap:8px">${tabs}</div>
    <input value="${s.q}" oninput="AB_STATE.q=this.value;renderAbhaCards()" placeholder="Search ID / name / ABHA..." style="${inp}border-color:#f59e0b;min-width:190px">
  </div>`;

  let body = "";
  if (s.tab === "reg") {
    const rows = s.patients.filter((r) => hit(r.code, r.name, r.mobile, r.abhaId, r.healthNo)).map((r) =>
      s.editId === r.id
        ? `<tr style="border-top:1px solid #f3f4f6;background:#fef3c7"><td>${r.code}</td><td><input id="abe-n-${r.id}" value="${r.name}" style="${inp}width:120px"></td><td>${r.mobile}</td><td>${r.gender}</td><td><input id="abe-a-${r.id}" value="${r.abhaId}" style="${inp}width:120px"></td><td><input id="abe-h-${r.id}" value="${r.healthNo}" style="${inp}width:110px"></td><td>${r.date}</td><td><button type="button" onclick="abSaveEdit('patients',${r.id})" style="${btn("#134e4a","#faf8f5")}">Save</button></td></tr>`
        : `<tr style="border-top:1px solid #f3f4f6"><td>${r.code}</td><td><b>${r.name}</b></td><td>${r.mobile}</td><td>${r.gender}</td><td>${r.abhaId}</td><td>${r.healthNo}</td><td>${r.date}</td><td><button type="button" onclick="abAct(x=>x.editId=${r.id})" style="${btn("#fef3c7","#78350f")}">Edit</button></td></tr>`
    ).join("");
    body = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
        <input id="ab-p-code" placeholder="Patient ID" style="${inp}width:90px">
        <input id="ab-p-name" placeholder="Patient Name" style="${inp}width:140px">
        <input id="ab-p-mob" placeholder="Mobile No." style="${inp}width:110px">
        <input id="ab-p-gen" placeholder="Gender" style="${inp}width:75px">
        <input id="ab-p-abha" placeholder="ABHA Address" style="${inp}width:145px">
        <input id="ab-p-hno" placeholder="Health ID No." style="${inp}width:120px">
        <input id="ab-p-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
        <button type="button" onclick="abAddPatient()" style="${btn("#134e4a","#faf8f5")}">Add</button>
      </div>
      <div style="overflow-x:auto"><table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>ID</th><th>Name</th><th>Mobile</th><th>Gender</th><th>ABHA Address</th><th>Health ID</th><th>Entry Date</th><th>Action</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="8" style="text-align:center;color:#6b7280">No records yet</td></tr>`}</tbody>
      </table></div>
    </div>`;
  } else {
    const rows = s.facilities.filter((r) => hit(r.facilityId, r.facilityName, r.code, r.serviceType, r.status)).map((r) =>
      s.editId === r.id
        ? `<tr style="border-top:1px solid #f3f4f6;background:#fef3c7"><td>${r.facilityId}</td><td><input id="abf-n-${r.id}" value="${r.facilityName}" style="${inp}width:125px"></td><td>${r.code}</td><td><input id="abf-t-${r.id}" value="${r.serviceType}" style="${inp}width:105px"></td><td><input id="abf-s-${r.id}" value="${r.status}" style="${inp}width:80px"></td><td>${r.qrNote}</td><td>${r.date}</td><td><button type="button" onclick="abSaveEdit('facilities',${r.id})" style="${btn("#134e4a","#faf8f5")}">Save</button></td></tr>`
        : `<tr style="border-top:1px solid #f3f4f6"><td>${r.facilityId}</td><td><b>${r.facilityName}</b></td><td>${r.code}</td><td>${r.serviceType}</td><td>${r.status}</td><td>${r.qrNote}</td><td>${r.date}</td><td><button type="button" onclick="abAct(x=>x.editId=${r.id})" style="${btn("#fef3c7","#78350f")}">Edit</button></td></tr>`
    ).join("");
    body = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
        <input id="ab-f-name" placeholder="Facility Name" style="${inp}width:140px">
        <input id="ab-f-fid" placeholder="Facility ID" style="${inp}width:105px">
        <input id="ab-f-code" placeholder="Code" style="${inp}width:80px">
        <input id="ab-f-type" placeholder="Service Type" style="${inp}width:115px">
        <input id="ab-f-st" placeholder="Status" style="${inp}width:85px">
        <input id="ab-f-qr" placeholder="QR / Link" style="${inp}width:95px">
        <input id="ab-f-date" type="date" value="${new Date().toISOString().slice(0, 10)}" style="${inp}">
        <button type="button" onclick="abAddFacility()" style="${btn("#134e4a","#faf8f5")}">Add</button>
      </div>
      <div style="overflow-x:auto"><table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>Facility ID</th><th>Facility Name</th><th>Code</th><th>Service Type</th><th>Status</th><th>QR / Link</th><th>Entry Date</th><th>Action</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="8" style="text-align:center;color:#6b7280">No records yet</td></tr>`}</tbody>
      </table></div>
    </div>`;
  }

  host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">${topBar}${body}</div>`;
}
const BS_STATE = { tab: "add", q: "", st: "all", editId: null, items: [], orders: [], bills: [] };
const bsAct = (fn) => { fn(BS_STATE); renderBuyingMedicine(); };
const bsV = (id) => (document.getElementById(id)?.value || "").trim();
const bsN = (id) => Number(bsV(id)) || 0;
const bsRs = (n) => "₹" + (Number(n) || 0).toFixed(2);
const bsToday = () => new Date().toISOString().slice(0, 10);

function bsAddItem() {
  const name = bsV("bs-i-name");
  const qty = bsN("bs-i-qty"), rate = bsN("bs-i-rate");
  if (!name || qty <= 0) return;
  const gross = qty * rate, disc = gross * (bsN("bs-i-disc") / 100);
  const sub = Math.max(0, gross - disc), gst = sub * (bsN("bs-i-gst") / 100);
  BS_STATE.items.push({
    id: Date.now(), code: bsV("bs-i-code") || "-", name, batch: bsV("bs-i-batch") || "-",
    exp: bsV("bs-i-exp") || "-", qty, free: bsN("bs-i-free"), mrp: bsN("bs-i-mrp"),
    rate, discPct: bsN("bs-i-disc"), gstPct: bsN("bs-i-gst"), gross, disc, gst, total: sub + gst
  });
  renderBuyingMedicine();
}

function bsSaveBill() {
  const sup = bsV("bs-b-sup"), billNo = bsV("bs-b-no");
  if (!sup || !BS_STATE.items.length) return;
  const tot = BS_STATE.items.reduce((a, r) => a + r.total, 0);
  BS_STATE.bills.unshift({
    id: Date.now(), poId: "ST-" + Date.now().toString().slice(-4),
    billDate: bsV("bs-b-date") || bsToday(), recDate: bsV("bs-b-rec") || bsToday(),
    billNo: billNo || "-", trn: bsV("bs-b-trn") || "-", sup, total: tot,
    remarks: bsV("bs-b-rem") || "-", items: [...BS_STATE.items],
    by: (typeof cbStaff === "function" ? cbStaff() : "Staff"), entry: bsToday()
  });
  BS_STATE.items = [];
  BS_STATE.tab = "hist";
  renderBuyingMedicine();
}

function bsAddOrder() {
  const sup = bsV("bo-sup"), med = bsV("bo-med"), qty = bsN("bo-qty"), rate = bsN("bo-rate");
  if (!sup || !med || qty <= 0) return;
  const sub = Math.max(0, qty * rate * (1 - bsN("bo-disc") / 100));
  const total = sub * (1 + bsN("bo-gst") / 100);
  BS_STATE.orders.unshift({
    id: Date.now(), poNo: "PO-" + Date.now().toString().slice(-4),
    sup, med, qty, rate, discPct: bsN("bo-disc"), gstPct: bsN("bo-gst"),
    total, date: bsV("bo-date") || bsToday(), due: bsV("bo-due") || "-", status: "Open"
  });
  renderBuyingMedicine();
}

function bsSaveOrderEdit(id) {
  const o = BS_STATE.orders.find((x) => x.id === id);
  if (!o) return;
  o.med = bsV(`boe-m-${id}`) || o.med;
  o.qty = bsN(`boe-q-${id}`) || o.qty;
  o.rate = bsN(`boe-r-${id}`) || o.rate;
  o.total = Math.max(0, o.qty * o.rate * (1 - o.discPct / 100)) * (1 + o.gstPct / 100);
  BS_STATE.editId = null;
  renderBuyingMedicine();
}

function bsReceiveOrder(id) {
  const o = BS_STATE.orders.find((x) => x.id === id);
  if (!o) return;
  o.status = "Closed";
  BS_STATE.bills.unshift({
    id: Date.now(), poId: o.poNo, billDate: bsToday(), recDate: bsToday(),
    billNo: o.poNo, trn: "-", sup: o.sup, total: o.total, remarks: "Received from Order List",
    by: (typeof cbStaff === "function" ? cbStaff() : "Staff"), entry: bsToday()
  });
  renderBuyingMedicine();
}

function renderBuyingMedicine() {
  const host = document.getElementById("pharma-stage") || document.body;
  const s = BS_STATE, q = s.q.toLowerCase();
  const hit = (...v) => !q || v.join(" ").toLowerCase().includes(q);
  const inp = "padding:6px 8px;border-radius:6px;border:1px solid #d6d3d1;font-size:12px;background:#fff;color:#134e4a;";
  const btn = (bg, fg, br = "0") => `padding:6px 11px;border-radius:6px;border:${br};background:${bg};color:${fg};font-size:12px;font-weight:700;cursor:pointer;`;

  const tabs = [["add", "1. Add Stock"], ["order", "2. Order List"], ["hist", "3. History"]].map(([k, l]) =>
    `<button type="button" onclick="bsAct(x=>{x.tab='${k}';x.editId=null})" style="${btn(s.tab===k?"#134e4a":"#fff", s.tab===k?"#faf8f5":"#134e4a", "1px solid #134e4a")}">${l}</button>`
  ).join("");

  const topBar = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
    <div style="display:flex;gap:8px">${tabs}</div>
    <input value="${s.q}" oninput="BS_STATE.q=this.value;renderBuyingMedicine()" placeholder="Search PO / supplier / item..." style="${inp}border-color:#f59e0b;min-width:190px">
  </div>`;

  let body = "";
  if (s.tab === "add") {
    const sum = s.items.reduce((a, r) => ({ qty: a.qty + r.qty, free: a.free + r.free, gross: a.gross + r.gross, disc: a.disc + r.disc, gst: a.gst + r.gst, tot: a.tot + r.total }), { qty: 0, free: 0, gross: 0, disc: 0, gst: 0, tot: 0 });
    const rows = s.items.map((r) => `<tr style="border-top:1px solid #f3f4f6"><td>${r.code}</td><td><b>${r.name}</b></td><td>${r.batch}</td><td>${r.exp}</td><td>${r.qty}</td><td>${r.free}</td><td>${r.gstPct}%</td><td>${bsRs(r.mrp)}</td><td>${bsRs(r.rate)}</td><td>${r.discPct}%</td><td>${bsRs(r.total)}</td><td><button type="button" onclick="bsAct(x=>{x.items=x.items.filter(i=>i.id!==${r.id})})" style="${btn("#fef3c7","#78350f")}">X</button></td></tr>`).join("");
    body = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
        <input id="bs-b-date" type="date" value="${bsToday()}" style="${inp}">
        <input id="bs-b-no" placeholder="Bill No." style="${inp}width:100px">
        <input id="bs-b-rec" type="date" value="${bsToday()}" style="${inp}">
        <input id="bs-b-sup" placeholder="Supplier Name" style="${inp}width:150px">
        <input id="bs-b-trn" placeholder="Trn. No." style="${inp}width:95px">
        <input id="bs-b-rem" placeholder="Remarks" style="${inp}width:140px">
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding:8px;background:#faf8f5;border-radius:8px;border:1px solid #fde68a">
        <input id="bs-i-code" placeholder="Code" style="${inp}width:70px">
        <input id="bs-i-name" placeholder="Item Name" style="${inp}width:130px">
        <input id="bs-i-batch" placeholder="Batch" style="${inp}width:80px">
        <input id="bs-i-exp" placeholder="Expiry" style="${inp}width:75px">
        <input id="bs-i-qty" type="number" placeholder="Qty" style="${inp}width:60px">
        <input id="bs-i-free" type="number" placeholder="Free" style="${inp}width:60px">
        <input id="bs-i-gst" type="number" placeholder="GST%" style="${inp}width:60px">
        <input id="bs-i-mrp" type="number" placeholder="MRP" style="${inp}width:65px">
        <input id="bs-i-rate" type="number" placeholder="Rate" style="${inp}width:65px">
        <input id="bs-i-disc" type="number" placeholder="Dis%" style="${inp}width:60px">
        <button type="button" onclick="bsAddItem()" style="${btn("#134e4a","#faf8f5")}">+</button>
      </div>
      <div style="overflow-x:auto"><table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>Code</th><th>Item</th><th>Batch</th><th>Expiry</th><th>Qty</th><th>Free</th><th>GST%</th><th>MRP</th><th>Rate</th><th>Dis%</th><th>Amount</th><th></th></tr></thead>
        <tbody>${rows || `<tr><td colspan="12" style="text-align:center;color:#6b7280">No items added</td></tr>`}</tbody>
      </table></div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid #fde68a;font-size:12px">
        <div>Qty: <b>${sum.qty}</b> (Free: ${sum.free}) | Gross: <b>${bsRs(sum.gross)}</b> | Disc: <b>${bsRs(sum.disc)}</b> | GST: <b>${bsRs(sum.gst)}</b> | Total: <b>${bsRs(sum.tot)}</b></div>
        <button type="button" onclick="bsSaveBill()" style="${btn("#134e4a","#faf8f5")}">Save Bill</button>
      </div>
    </div>`;
  } else if (s.tab === "order") {
    const openCnt = s.orders.filter((o) => o.status === "Open").length;
    const closedCnt = s.orders.filter((o) => o.status === "Closed").length;
    const openAmt = s.orders.filter((o) => o.status === "Open").reduce((a, o) => a + o.total, 0);
    const list = s.orders.filter((o) => (s.st === "all" || o.status === s.st) && hit(o.poNo, o.sup, o.med, o.status));
    const rows = list.map((o) => s.editId === o.id
      ? `<tr style="border-top:1px solid #f3f4f6;background:#fef3c7"><td>${o.poNo}</td><td>${o.sup}</td><td><input id="boe-m-${o.id}" value="${o.med}" style="${inp}width:120px"></td><td><input id="boe-q-${o.id}" type="number" value="${o.qty}" style="${inp}width:60px"></td><td><input id="boe-r-${o.id}" type="number" value="${o.rate}" style="${inp}width:65px"></td><td>${bsRs(o.total)}</td><td>${o.status}</td><td><button type="button" onclick="bsSaveOrderEdit(${o.id})" style="${btn("#134e4a","#faf8f5")}">Save</button></td></tr>`
      : `<tr style="border-top:1px solid #f3f4f6"><td><b>${o.poNo}</b></td><td>${o.sup}</td><td>${o.med}</td><td>${o.qty}</td><td>${bsRs(o.rate)}</td><td><b>${bsRs(o.total)}</b></td><td><span style="padding:2px 7px;border-radius:10px;background:${o.status==="Open"?"#fef3c7":"#d1fae5"};color:${o.status==="Open"?"#78350f":"#134e4a"};font-weight:700">${o.status}</span></td><td style="white-space:nowrap"><button type="button" onclick="bsAct(x=>x.editId=${o.id})" style="${btn("#fef3c7","#78350f")}">Edit</button> ${o.status==="Open"?`<button type="button" onclick="bsReceiveOrder(${o.id})" style="${btn("#134e4a","#faf8f5")}">Receive</button>`:""} <button type="button" onclick="bsAct(x=>{x.orders=x.orders.filter(r=>r.id!==${o.id})})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Del</button></td></tr>`
    ).join("");
    const fBtns = [["all", "All"], ["Open", "Open"], ["Closed", "Closed"]].map(([k, l]) =>
      `<button type="button" onclick="bsAct(x=>x.st='${k}')" style="${btn(s.st===k?"#134e4a":"#fff", s.st===k?"#faf8f5":"#134e4a", "1px solid #fde68a")}">${l}</button>`
    ).join("");
    body = `<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px">
      <div style="flex:1;min-width:120px;background:#fff;padding:10px;border-radius:8px;border:1px solid #fde68a"><div style="font-size:11px;color:#78350f">OPEN ORDERS</div><b style="font-size:18px">${openCnt}</b> <span style="font-size:11px;color:#6b7280">(${bsRs(openAmt)})</span></div>
      <div style="flex:1;min-width:120px;background:#fff;padding:10px;border-radius:8px;border:1px solid #fde68a"><div style="font-size:11px;color:#134e4a">CLOSED ORDERS</div><b style="font-size:18px">${closedCnt}</b></div>
      <div style="flex:1;min-width:120px;background:#fff;padding:10px;border-radius:8px;border:1px solid #fde68a"><div style="font-size:11px;color:#134e4a">ALL ORDERS</div><b style="font-size:18px">${s.orders.length}</b></div>
    </div>
    <div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
        <input id="bo-sup" placeholder="Supplier / Dealer" style="${inp}width:130px">
        <input id="bo-med" placeholder="Medicine Name" style="${inp}width:135px">
        <input id="bo-qty" type="number" placeholder="Qty" style="${inp}width:60px">
        <input id="bo-rate" type="number" placeholder="Rate" style="${inp}width:65px">
        <input id="bo-disc" type="number" placeholder="Dis%" style="${inp}width:60px">
        <input id="bo-gst" type="number" placeholder="GST%" style="${inp}width:60px">
        <input id="bo-date" type="date" value="${bsToday()}" style="${inp}">
        <input id="bo-due" type="date" title="Expected delivery" style="${inp}">
        <button type="button" onclick="bsAddOrder()" style="${btn("#134e4a","#faf8f5")}">+ New Order</button>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:8px">${fBtns}</div>
      <div style="overflow-x:auto"><table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>PO No.</th><th>Supplier</th><th>Medicine</th><th>Qty</th><th>Rate</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="8" style="text-align:center;color:#6b7280">No orders yet</td></tr>`}</tbody>
      </table></div>
    </div>`;
  } else {
    const list = s.bills.filter((b) => hit(b.poId, b.billNo, b.sup, b.trn));
    const pageTot = list.reduce((a, b) => a + b.total, 0);
    const rows = list.map((b) => `<tr style="border-top:1px solid #f3f4f6"><td><b>${b.poId}</b></td><td>${b.billDate}</td><td>${b.billNo}</td><td>${b.sup}</td><td>${b.trn}</td><td><b>${bsRs(b.total)}</b></td><td>${b.entry}</td><td>${b.by}</td></tr>`).join("");
    body = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <div style="overflow-x:auto"><table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>ID</th><th>Bill Date</th><th>Bill No.</th><th>Supplier</th><th>Trn. No.</th><th>Total Amount</th><th>Entry Date</th><th>Created By</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="8" style="text-align:center;color:#6b7280">No purchase history yet</td></tr>`}</tbody>
      </table></div>
      <div style="text-align:right;margin-top:8px;padding-top:8px;border-top:1px solid #fde68a;font-size:12px">Page Total: <b>${bsRs(pageTot)}</b></div>
    </div>`;
  }

  host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">${topBar}${body}</div>`;
}
const ST_STATE = {
  tab: "sync", q: "", editId: null, showForm: false, msg: "",
  sync: { hospital: "", branchCode: "", superadminAccess: true, autoSync: true, lastSync: "" },
  print: { paper: "A4", gstBreakup: true, letterhead: true, marginMm: 10, footer: "" },
  pharmacies: [], staff: [],
  mobile: { hasOld: "yes", current: "", updated: "" },
  email: { current: "", updated: "", verify: true },
  pass: { updated: "", show: false }
};
const stAct = (fn) => { fn(ST_STATE); renderSettings(); };
const stV = (id) => (document.getElementById(id)?.value || "").trim();
const stC = (id) => !!document.getElementById(id)?.checked;

function stSavePharmacy() {
  const name = stV("st-ph-name");
  if (!name) return;
  const id = ST_STATE.editId || Date.now();
  const rec = {
    id, code: stV("st-ph-code") || ("PH-" + String(id).slice(-4)),
    name, owner: stV("st-ph-owner") || "-", phone: stV("st-ph-phone") || "-", email: stV("st-ph-email") || "-",
    drugLic: stV("st-ph-dl") || "-", foodLic: stV("st-ph-fl") || "-", gst: stV("st-ph-gst") || "-", pan: stV("st-ph-pan") || "-",
    addr: stV("st-ph-addr") || "-", city: stV("st-ph-city") || "-", state: stV("st-ph-state") || "-", pin: stV("st-ph-pin") || "-",
    bank: stV("st-ph-bank") || "-", ifsc: stV("st-ph-ifsc") || "-", acct: stV("st-ph-acct") || "-", notes: stV("st-ph-notes") || "-",
    offDay: stV("st-ph-off") || "None", open: stV("st-ph-open") || "08:00", close: stV("st-ph-close") || "22:00",
    active: stC("st-ph-act")
  };
  const i = ST_STATE.pharmacies.findIndex((p) => p.id === id);
  if (i >= 0) ST_STATE.pharmacies[i] = rec; else ST_STATE.pharmacies.unshift(rec);
  ST_STATE.editId = null; ST_STATE.showForm = false; ST_STATE.msg = "Pharmacy saved";
  renderSettings();
}

function stSaveStaff() {
  const first = stV("st-sf-first"), last = stV("st-sf-last");
  if (!first || !last) return;
  const id = ST_STATE.editId || Date.now();
  const prev = ST_STATE.staff.find((x) => x.id === id);
  const rec = {
    id, code: prev?.code || ("ST-" + String(id).slice(-4)),
    first, last, role: stV("st-sf-role") || "Counter Staff",
    phone: stV("st-sf-phone") || "-", email: stV("st-sf-email") || "-",
    pan: stV("st-sf-pan") || "-", addr: stV("st-sf-addr") || "-",
    pin: stV("st-sf-pin") || "-", state: stV("st-sf-state") || "-",
    bank: stV("st-sf-bank") || "-", ifsc: stV("st-sf-ifsc") || "-", acct: stV("st-sf-acct") || "-",
    pass: stV("st-sf-pass") || prev?.pass || "••••••",
    created: prev?.created || new Date().toISOString().slice(0, 10),
    active: stC("st-sf-act")
  };
  const i = ST_STATE.staff.findIndex((x) => x.id === id);
  if (i >= 0) ST_STATE.staff[i] = rec; else ST_STATE.staff.unshift(rec);
  ST_STATE.editId = null; ST_STATE.showForm = false; ST_STATE.msg = "Staff access saved";
  renderSettings();
}
function stSaveMobile() {
  const num = stV("st-mb-new"), pass = stV("st-mb-pass");
  if (!/^\d{10}$/.test(num)) { ST_STATE.msg = "Enter a valid 10-digit phone number"; renderSettings(); return; }
  if (!pass) { ST_STATE.msg = "Confirm with your current password"; renderSettings(); return; }
  ST_STATE.mobile.current = num;
  ST_STATE.mobile.updated = new Date().toISOString().slice(0, 10);
  ST_STATE.msg = "Phone number updated";
  renderSettings();
}
function stSaveEmail() {
  const addr = stV("st-em-new"), pass = stV("st-em-pass");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) { ST_STATE.msg = "Enter a valid email address"; renderSettings(); return; }
  if (!pass) { ST_STATE.msg = "Confirm with your login password"; renderSettings(); return; }
  ST_STATE.email.current = addr;
  ST_STATE.email.verify = stC("st-em-ver");
  ST_STATE.email.updated = new Date().toISOString().slice(0, 10);
  ST_STATE.msg = "Email updated";
  renderSettings();
}
function stSavePassword() {
  const cur = stV("st-pw-cur"), p1 = stV("st-pw-new"), p2 = stV("st-pw-con");
  if (!cur) { ST_STATE.msg = "Enter your current password"; renderSettings(); return; }
  if (p1.length < 6) { ST_STATE.msg = "New password must be at least 6 characters"; renderSettings(); return; }
  if (p1 !== p2) { ST_STATE.msg = "New passwords do not match"; renderSettings(); return; }
  ST_STATE.pass.updated = new Date().toISOString().slice(0, 10);
  ST_STATE.msg = "Password updated";
  renderSettings();
}
function stSaveSync() {
  ST_STATE.sync = {
    ...ST_STATE.sync,
    hospital: stV("st-sy-hosp"),
    branchCode: stV("st-sy-code"),
    autoSync: stC("st-sy-auto")
  };
  ST_STATE.msg = "Branch & Sync settings saved";
  renderSettings();
}
function stRunSyncNow() {
  ST_STATE.sync.lastSync = new Date().toLocaleString("en-IN");
  ST_STATE.msg = "Synced with hospital branch";
  renderSettings();
}
function stSavePrint() {
  ST_STATE.print = {
    paper: stV("st-pr-paper") || "A4",
    marginMm: Number(stV("st-pr-mar")) || 0,
    footer: stV("st-pr-foot"),
    gstBreakup: stC("st-pr-gst"),
    letterhead: stC("st-pr-lh")
  };
  ST_STATE.msg = "Bill & Print Setup saved";
  renderSettings();
}
function renderSettings() {
  const host = document.getElementById("pharma-stage") || document.body;
  const s = ST_STATE, q = s.q.toLowerCase();
  const hit = (...v) => !q || v.join(" ").toLowerCase().includes(q);
  const inp = "padding:6px 8px;border-radius:6px;border:1px solid #d6d3d1;font-size:12px;background:#fff;color:#134e4a;width:100%;box-sizing:border-box;";
  const btn = (bg, fg, br = "0") => `padding:6px 11px;border-radius:6px;border:${br};background:${bg};color:${fg};font-size:12px;font-weight:700;cursor:pointer;`;
  const grid = "display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-bottom:10px;";
  const lbl = (t, html) => `<label style="display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:700;color:#78350f">${t}${html}</label>`;

  const tabList = [
    ["sync", "1. Branch & Sync"], ["pharma", "2. Linked Pharmacies"], ["print", "3. Bill & Print Setup"],
    ["staff", "4. Staff Access"], ["mob", "5. Update Mobile"], ["mail", "6. Update Email"], ["pass", "7. Reset Password"]
  ];
  const tabs = tabList.map(([k, l]) =>
    `<button type="button" onclick="stAct(x=>{x.tab='${k}';x.editId=null;x.showForm=false;x.msg=''})" style="${btn(s.tab===k?"#134e4a":"#fff", s.tab===k?"#faf8f5":"#134e4a", "1px solid #134e4a")}">${l}</button>`
  ).join("");

  const topBar = `<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #fde68a">
    <div style="display:flex;flex-wrap:wrap;gap:6px">${tabs}</div>
    ${s.tab === "pharma" || s.tab === "staff" ? `<input value="${s.q}" oninput="ST_STATE.q=this.value;renderSettings()" placeholder="Search..." style="padding:6px 8px;border-radius:6px;border:1px solid #f59e0b;font-size:12px;min-width:150px">` : ""}
  </div>${s.msg ? `<div style="background:#fef3c7;color:#78350f;border:1px solid #fde68a;padding:6px 10px;border-radius:8px;font-size:12px;margin-bottom:10px;font-weight:700">${s.msg}</div>` : ""}`;

  let body = "";
  if (s.tab === "pharma") {
    const cur = s.editId ? s.pharmacies.find((p) => p.id === s.editId) : null;
    const form = s.showForm ? `<div style="background:#faf8f5;padding:12px;border-radius:8px;border:1px solid #fde68a;margin-bottom:12px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">${cur ? "Edit Pharmacy" : "Add New Pharmacy"}</div>
      <div style="${grid}">
        ${lbl("Store Name*", `<input id="st-ph-name" value="${cur?.name||""}" placeholder="Pharmacy name" style="${inp}">`)}
        ${lbl("Contact Person*", `<input id="st-ph-owner" value="${cur?.owner||""}" placeholder="Manager / Contact" style="${inp}">`)}
        ${lbl("Phone Number*", `<input id="st-ph-phone" value="${cur?.phone||""}" placeholder="Mobile" style="${inp}">`)}
        ${lbl("Email Address*", `<input id="st-ph-email" value="${cur?.email||""}" placeholder="Email" style="${inp}">`)}
        ${lbl("Open Time*", `<input id="st-ph-open" type="time" value="${cur?.open||"08:00"}" style="${inp}">`)}
        ${lbl("Close Time*", `<input id="st-ph-close" type="time" value="${cur?.close||"22:00"}" style="${inp}">`)}
        ${lbl("Closed Day", `<select id="st-ph-off" style="${inp}">${["None","Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map(d=>`<option ${cur?.offDay===d?"selected":""}>${d}</option>`).join("")}</select>`)}
        ${lbl("Street Address*", `<input id="st-ph-addr" value="${cur?.addr||""}" placeholder="Address" style="${inp}">`)}
        ${lbl("City", `<input id="st-ph-city" value="${cur?.city||""}" placeholder="City" style="${inp}">`)}
        ${lbl("State", `<input id="st-ph-state" value="${cur?.state||""}" placeholder="State" style="${inp}">`)}
        ${lbl("PIN Code*", `<input id="st-ph-pin" value="${cur?.pin||""}" placeholder="PIN" style="${inp}">`)}
        ${lbl("Drug Licence*", `<input id="st-ph-dl" value="${cur?.drugLic||""}" placeholder="Licence No." style="${inp}">`)}
        ${lbl("Food Licence", `<input id="st-ph-fl" value="${cur?.foodLic||""}" placeholder="FSSAI / Food No." style="${inp}">`)}
        ${lbl("Tax / GST No.*", `<input id="st-ph-gst" value="${cur?.gst||""}" placeholder="GSTIN" style="${inp}">`)}
        ${lbl("PAN No.*", `<input id="st-ph-pan" value="${cur?.pan||""}" placeholder="PAN" style="${inp}">`)}
        ${lbl("Bank Name", `<input id="st-ph-bank" value="${cur?.bank||""}" placeholder="Bank" style="${inp}">`)}
        ${lbl("IFSC Code", `<input id="st-ph-ifsc" value="${cur?.ifsc||""}" placeholder="IFSC" style="${inp}">`)}
        ${lbl("Account No.", `<input id="st-ph-acct" value="${cur?.acct||""}" placeholder="Account No." style="${inp}">`)}
        ${lbl("Notes / Terms", `<input id="st-ph-notes" value="${cur?.notes||""}" placeholder="Terms & details" style="${inp}">`)}
        ${lbl("Pharmacy Code", `<input id="st-ph-code" value="${cur?.code||""}" placeholder="Auto if empty" style="${inp}">`)}
      </div>
      <div style="font-size:12px;margin-bottom:10px"><label><input id="st-ph-act" type="checkbox" ${(cur?cur.active:true)?"checked":""}> Active</label></div>
      <button type="button" onclick="stSavePharmacy()" style="${btn("#134e4a","#faf8f5")}">Save Pharmacy</button>
      <button type="button" onclick="stAct(x=>{x.showForm=false;x.editId=null})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Cancel</button>
    </div>` : "";
    const rows = s.pharmacies.filter((p) => hit(p.code, p.name, p.addr, p.city, p.phone)).map((p) =>
      `<tr style="border-top:1px solid #f3f4f6"><td><b>${p.code}</b></td><td>${p.name}</td><td>${p.addr}, ${p.city}</td><td>${p.open}–${p.close} (${p.offDay})</td><td>${p.phone}</td><td>${p.active?"Active":"Off"}</td><td><button type="button" onclick="stAct(x=>{x.editId=${p.id};x.showForm=true})" style="${btn("#fef3c7","#78350f")}">Edit</button> <button type="button" onclick="stAct(x=>{x.pharmacies=x.pharmacies.filter(r=>r.id!==${p.id})})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Del</button></td></tr>`
    ).join("");
    body = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <b style="font-size:13px">Connected Pharmacies (${s.pharmacies.length})</b>
        <button type="button" onclick="stAct(x=>{x.editId=null;x.showForm=true})" style="${btn("#134e4a","#faf8f5")}">+ Add New Pharmacy</button>
      </div>${form}
      <div style="overflow-x:auto"><table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>Code</th><th>Store Name</th><th>Location</th><th>Hours</th><th>Phone</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="7" style="text-align:center;color:#6b7280">No pharmacies linked yet</td></tr>`}</tbody>
      </table></div>
    </div>`;
  } else if (s.tab === "staff") {
    const cur = s.editId ? s.staff.find((x) => x.id === s.editId) : null;
    const form = s.showForm ? `<div style="background:#faf8f5;padding:12px;border-radius:8px;border:1px solid #fde68a;margin-bottom:12px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">${cur ? "Edit Staff Member" : "Add Staff Member"}</div>
      <div style="${grid}">
        ${lbl("Given Name*", `<input id="st-sf-first" value="${cur?.first||""}" placeholder="First name" style="${inp}">`)}
        ${lbl("Family Name*", `<input id="st-sf-last" value="${cur?.last||""}" placeholder="Last name" style="${inp}">`)}
        ${lbl("Access Role", `<select id="st-sf-role" style="${inp}">${["Counter Staff","Pharmacist","Stock Keeper","Billing Clerk","Manager"].map(r=>`<option ${cur?.role===r?"selected":""}>${r}</option>`).join("")}</select>`)}
        ${lbl("Mobile No.*", `<input id="st-sf-phone" value="${cur?.phone||""}" placeholder="Phone" style="${inp}">`)}
        ${lbl("Email ID*", `<input id="st-sf-email" value="${cur?.email||""}" placeholder="Email" style="${inp}">`)}
        ${lbl("Login Password", `<input id="st-sf-pass" type="password" value="" placeholder="${cur?"Leave blank to keep":"Set password"}" style="${inp}">`)}
        ${lbl("PAN No.*", `<input id="st-sf-pan" value="${cur?.pan||""}" placeholder="PAN" style="${inp}">`)}
        ${lbl("Street Address*", `<input id="st-sf-addr" value="${cur?.addr||""}" placeholder="Address" style="${inp}">`)}
        ${lbl("State", `<input id="st-sf-state" value="${cur?.state||""}" placeholder="State" style="${inp}">`)}
        ${lbl("PIN Code", `<input id="st-sf-pin" value="${cur?.pin||""}" placeholder="PIN" style="${inp}">`)}
        ${lbl("Bank Name", `<input id="st-sf-bank" value="${cur?.bank||""}" placeholder="Bank" style="${inp}">`)}
        ${lbl("IFSC Code", `<input id="st-sf-ifsc" value="${cur?.ifsc||""}" placeholder="IFSC" style="${inp}">`)}
        ${lbl("Account No.", `<input id="st-sf-acct" value="${cur?.acct||""}" placeholder="Account No." style="${inp}">`)}
      </div>
      <div style="font-size:12px;margin-bottom:10px"><label><input id="st-sf-act" type="checkbox" ${(cur?cur.active:true)?"checked":""}> Active Access</label></div>
      <button type="button" onclick="stSaveStaff()" style="${btn("#134e4a","#faf8f5")}">${cur?"Update":"Save"} Staff</button>
      <button type="button" onclick="stAct(x=>{x.showForm=false;x.editId=null})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Cancel</button>
    </div>` : "";
    const rows = s.staff.filter((r) => hit(r.code, r.first, r.last, r.role, r.phone, r.email, r.addr)).map((r) =>
      `<tr style="border-top:1px solid #f3f4f6"><td><b>${r.code}</b></td><td>${r.role}</td><td>${r.first}</td><td>${r.last}</td><td>${r.phone}</td><td>${r.email}</td><td>${r.addr}</td><td>${r.created}</td><td>${r.active?"Active":"Off"}</td><td><button type="button" onclick="stAct(x=>{x.editId=${r.id};x.showForm=true})" style="${btn("#fef3c7","#78350f")}">Edit</button> <button type="button" onclick="stAct(x=>{x.staff=x.staff.filter(i=>i.id!==${r.id})})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Del</button></td></tr>`
    ).join("");
    body = `<div style="background:#fff;padding:12px;border-radius:10px;border:1px solid #fde68a">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <b style="font-size:13px">Pharmacy Staff & Access (${s.staff.length})</b>
        <button type="button" onclick="stAct(x=>{x.editId=null;x.showForm=true})" style="${btn("#134e4a","#faf8f5")}">+ Add Staff</button>
      </div>${form}
      <div style="overflow-x:auto"><table width="100%" cellpadding="5" style="border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;background:#faf8f5"><th>ID</th><th>Role</th><th>First Name</th><th>Last Name</th><th>Mobile</th><th>Email</th><th>Address</th><th>Added On</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="10" style="text-align:center;color:#6b7280">No staff accounts added yet</td></tr>`}</tbody>
      </table></div>
    </div>`;
  } else if (s.tab === "mob") {
    body = `<div style="background:#fff;padding:14px;border-radius:10px;border:1px solid #fde68a;max-width:460px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">Update Registered Phone</div>
      ${s.mobile.current ? `<div style="font-size:11px;color:#6b7280;margin-bottom:10px">Current: <b>${s.mobile.current}</b> · Updated: ${s.mobile.updated}</div>` : ""}
      <div style="display:flex;flex-direction:column;gap:8px">
        ${lbl("New 10-Digit Phone Number*", `<input id="st-mb-new" type="tel" maxlength="10" placeholder="Enter new number" style="${inp}">`)}
        ${lbl("Still Have Access to Previous Number?", `<select id="st-mb-old" onchange="ST_STATE.mobile.hasOld=this.value" style="${inp}"><option value="yes" ${s.mobile.hasOld==="yes"?"selected":""}>Yes, I can receive OTP</option><option value="no" ${s.mobile.hasOld==="no"?"selected":""}>No, lost access</option></select>`)}
        ${lbl("Confirm Current Password*", `<input id="st-mb-pass" type="password" placeholder="Enter login password" style="${inp}">`)}
        <div style="display:flex;gap:8px;margin-top:4px">
          <button type="button" onclick="stSaveMobile()" style="${btn("#134e4a","#faf8f5")}">Save Phone</button>
          <button type="button" onclick="stAct(x=>{x.msg='';x.mobile.hasOld='yes'})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Clear</button>
        </div>
      </div>
    </div>`;
     } else if (s.tab === "mail") {
    body = `<div style="background:#fff;padding:14px;border-radius:10px;border:1px solid #fde68a;max-width:460px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">Update Account Email</div>
      ${s.email.current ? `<div style="font-size:11px;color:#6b7280;margin-bottom:10px">Current: <b>${s.email.current}</b> · Updated: ${s.email.updated}</div>` : ""}
      <div style="display:flex;flex-direction:column;gap:8px">
        ${lbl("New Email Address*", `<input id="st-em-new" type="email" placeholder="name@example.com" style="${inp}">`)}
        ${lbl("Current Login Password*", `<input id="st-em-pass" type="password" placeholder="Enter password to confirm" style="${inp}">`)}
        <label style="font-size:12px"><input id="st-em-ver" type="checkbox" ${s.email.verify?"checked":""}> Send verification link to new email</label>
        <div style="display:flex;gap:8px;margin-top:4px">
          <button type="button" onclick="stSaveEmail()" style="${btn("#134e4a","#faf8f5")}">Save Email</button>
          <button type="button" onclick="stAct(x=>{x.msg=''})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Clear</button>
        </div>
      </div>
    </div>`;
       } else if (s.tab === "pass") {
    const t = s.pass.show ? "text" : "password";
    body = `<div style="background:#fff;padding:14px;border-radius:10px;border:1px solid #fde68a;max-width:460px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">Reset Account Password</div>
      ${s.pass.updated ? `<div style="font-size:11px;color:#6b7280;margin-bottom:10px">Last updated: <b>${s.pass.updated}</b></div>` : ""}
      <div style="display:flex;flex-direction:column;gap:8px">
        ${lbl("Current Password*", `<input id="st-pw-cur" type="${t}" placeholder="Enter current password" style="${inp}">`)}
        ${lbl("New Password* (6+ chars)", `<input id="st-pw-new" type="${t}" placeholder="Create new password" style="${inp}">`)}
        ${lbl("Confirm New Password*", `<input id="st-pw-con" type="${t}" placeholder="Re-enter new password" style="${inp}">`)}
        <label style="font-size:12px"><input type="checkbox" ${s.pass.show?"checked":""} onchange="stAct(x=>{x.pass.show=this.checked})"> Show passwords</label>
        <div style="display:flex;gap:8px;margin-top:4px">
          <button type="button" onclick="stSavePassword()" style="${btn("#134e4a","#faf8f5")}">Update Password</button>
          <button type="button" onclick="stAct(x=>{x.msg=''})" style="${btn("#fff","#78350f","1px solid #fde68a")}">Clear</button>
        </div>
      </div>
    </div>`;
           } else if (s.tab === "sync") {
    body = `<div style="background:#fff;padding:14px;border-radius:10px;border:1px solid #fde68a;max-width:560px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">Hospital Branch & Sync</div>
      ${s.sync.lastSync ? `<div style="font-size:11px;color:#6b7280;margin-bottom:10px">Last synced: <b>${s.sync.lastSync}</b></div>` : ""}
      <div style="${grid}">
        ${lbl("Connected Hospital", `<input id="st-sy-hosp" value="${s.sync.hospital}" placeholder="Hospital name" style="${inp}">`)}
        ${lbl("Branch ID / Code", `<input id="st-sy-code" value="${s.sync.branchCode}" placeholder="e.g. BR-01" style="${inp}">`)}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12px;margin-bottom:10px">
        <label><input id="st-sy-auto" type="checkbox" ${s.sync.autoSync?"checked":""}> Auto-sync stock & bills</label>
      </div>
      <div style="display:flex;gap:8px">
        <button type="button" onclick="stSaveSync()" style="${btn("#134e4a","#faf8f5")}">Save Sync</button>
        <button type="button" onclick="stRunSyncNow()" style="${btn("#fef3c7","#78350f")}">Sync Now</button>
      </div>
    </div>`;
  } else if (s.tab === "print") {
    body = `<div style="background:#fff;padding:14px;border-radius:10px;border:1px solid #fde68a;max-width:560px">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">Bill & Print Setup</div>
      <div style="${grid}">
        ${lbl("Print Format", `<select id="st-pr-paper" style="${inp}">${["A4","A5","Thermal 80mm","Thermal 58mm"].map(x=>`<option ${s.print.paper===x?"selected":""}>${x}</option>`).join("")}</select>`)}
        ${lbl("Page Margin (mm)", `<input id="st-pr-mar" type="number" value="${s.print.marginMm}" style="${inp}">`)}
        ${lbl("Bill Footer Note", `<input id="st-pr-foot" value="${s.print.footer}" placeholder="Return / batch note" style="${inp}">`)}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12px;margin-bottom:10px">
        <label><input id="st-pr-gst" type="checkbox" ${s.print.gstBreakup?"checked":""}> Print GST breakup</label>
        <label><input id="st-pr-lh" type="checkbox" ${s.print.letterhead?"checked":""}> Include hospital header</label>
      </div>
      <button type="button" onclick="stSavePrint()" style="${btn("#134e4a","#faf8f5")}">Save Print Setup</button>
    </div>`;
  } else {
    body = `<div style="background:#fff;padding:24px;border-radius:10px;border:1px solid #fde68a;min-height:180px"></div>`;
  }
  host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">${topBar}${body}</div>`;
}
const PD_STATE = {
  range: "7d",
  kpi: { catalog: 0, billsToday: 0, stockIn: 0, openPos: 0, mrpVal: 0, saleVal: 0, units: 0, netMargin: 0, grossSales: 0 },
  trend: [0, 0, 0, 0, 0, 0, 0],
  split: { counter: 55, returnAdj: 15, stockBuy: 30 }
};
const pdRs = (n) => "₹" + (Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const pdV = (id) => Number(document.getElementById(id)?.value) || 0;

function pdApplyMetrics() {
  const s = pdV("pd-in-sale"), p = pdV("pd-in-pur"), u = pdV("pd-in-units"), c = pdV("pd-in-cat");
  if (c) PD_STATE.kpi.catalog = c;
  if (u) { PD_STATE.kpi.units = u; PD_STATE.kpi.mrpVal = +(u * 125).toFixed(2); PD_STATE.kpi.saleVal = +(u * 104).toFixed(2); }
  if (s) {
    PD_STATE.kpi.grossSales += s;
    PD_STATE.kpi.billsToday += 1;
    PD_STATE.kpi.netMargin = +(PD_STATE.kpi.grossSales * 0.18).toFixed(2);
    PD_STATE.trend[PD_STATE.trend.length - 1] = +(PD_STATE.trend[PD_STATE.trend.length - 1] + s).toFixed(2);
  }
  if (p) { PD_STATE.kpi.stockIn = +(PD_STATE.kpi.stockIn + p).toFixed(2); PD_STATE.kpi.openPos += 1; }
  renderPharmaDashboard();
}

function renderPharmaDashboard() {
  const host = document.getElementById("pharma-stage") || document.body;
  const k = PD_STATE.kpi, tr = PD_STATE.trend, sp = PD_STATE.split;
  const maxV = Math.max(100, ...tr), w = 420, h = 130;
  const pts = tr.map((v, i) => {
    const x = 28 + (i * (w - 44)) / Math.max(1, tr.length - 1);
    const y = h - 22 - ((v / maxV) * (h - 38));
    return `${x},${y}`;
  }).join(" ");
  const labels = PD_STATE.range === "7d" ? ["M", "T", "W", "T", "F", "S", "S"] : ["W1", "W2", "W3", "W4", "W5", "W6", "W7"];
  const xTicks = labels.map((lb, i) => {
    const x = 28 + (i * (w - 44)) / Math.max(1, labels.length - 1);
    return `<text x="${x}" y="${h - 4}" text-anchor="middle" font-size="10" fill="#78350f">${lb}</text>`;
  }).join("");

  const r = 42, cx = 56, cy = 56, circ = 2 * Math.PI * r;
  const totSp = Math.max(1, sp.counter + sp.returnAdj + sp.stockBuy);
  const seg1 = (sp.counter / totSp) * circ, seg2 = (sp.returnAdj / totSp) * circ, seg3 = (sp.stockBuy / totSp) * circ;

  const card = (title, val, sub, dark = false) =>
    `<div style="background:${dark ? "#134e4a" : "#fff"};color:${dark ? "#faf8f5" : "#134e4a"};border:1px solid ${dark ? "#134e4a" : "#fde68a"};border-radius:10px;padding:12px">
      <div style="font-size:11px;font-weight:700;opacity:0.8">${title}</div>
      <div style="font-size:18px;font-weight:800;margin:4px 0">${val}</div>
      <div style="font-size:11px;color:${dark ? "#fef3c7" : "#78350f"}">${sub}</div>
    </div>`;
  const inp = "padding:6px 8px;border-radius:6px;border:1px solid #d6d3d1;font-size:12px;width:110px;color:#134e4a;background:#fff;";

  host.innerHTML = `<div style="background:#faf8f5;color:#134e4a;padding:16px;border-radius:12px;font-family:sans-serif">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
      <div><b style="font-size:16px">Pharmacy Live Pulse</b><div style="font-size:11px;color:#78350f">Arvion Dispensary Telemetry</div></div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <input id="pd-in-cat" type="number" placeholder="Catalog SKUs" style="${inp}">
        <input id="pd-in-units" type="number" placeholder="Stock Units" style="${inp}">
        <input id="pd-in-sale" type="number" placeholder="Add Sale ₹" style="${inp}">
        <input id="pd-in-pur" type="number" placeholder="Add Stock ₹" style="${inp}">
        <button type="button" onclick="pdApplyMetrics()" style="padding:6px 12px;border-radius:6px;border:0;background:#134e4a;color:#faf8f5;font-size:12px;font-weight:700;cursor:pointer">Update</button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin-bottom:10px">
      ${card("Catalog Items", k.catalog, "Active formulations")}
      ${card("Counter Bills", k.billsToday, "Invoices generated")}
      ${card("Stock Purchases", pdRs(k.stockIn), "Inward supply value")}
      ${card("Active Orders", k.openPos, "Pending inward")}
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-bottom:12px">
      ${card("Valuation @ MRP", pdRs(k.mrpVal), "Shelf ceiling value", true)}
      ${card("Valuation @ Sale Rate", pdRs(k.saleVal), "Projected counter realization")}
      ${card("Available Units", k.units.toLocaleString("en-IN"), "Countable pack units")}
    </div>

    <div style="display:grid;grid-template-columns:220px 1fr;gap:10px;margin-bottom:12px">
      <div style="display:flex;flex-direction:column;gap:10px">
        ${card("Estimated Margin", pdRs(k.netMargin), "Current session")}
        ${card("Counter Revenue", pdRs(k.grossSales), "Billed total")}
      </div>
      <div style="background:#fff;border:1px solid #fde68a;border-radius:10px;padding:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <b style="font-size:13px">Dispensing Trend</b>
          <select onchange="PD_STATE.range=this.value;renderPharmaDashboard()" style="padding:4px 8px;border-radius:6px;border:1px solid #f59e0b;font-size:11px;color:#134e4a;background:#fef3c7">
            <option value="7d" ${PD_STATE.range==="7d"?"selected":""}>Last 7 Days</option>
            <option value="7w" ${PD_STATE.range==="7w"?"selected":""}>Last 7 Weeks</option>
          </select>
        </div>
        <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">
          <line x1="28" y1="${h-22}" x2="${w-12}" y2="${h-22}" stroke="#fde68a"/>
          <polyline fill="none" stroke="#134e4a" stroke-width="2.5" points="${pts}"/>
          ${xTicks}
        </svg>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:10px">
      <div style="background:#fff;border:1px solid #fde68a;border-radius:10px;padding:12px">
        <b style="font-size:13px">Monthly Activity Bars</b>
        <div style="display:flex;align-items:flex-end;gap:8px;height:110px;margin-top:12px;padding-top:8px;border-bottom:1px solid #fde68a">
          ${["Oct","Nov","Dec","Jan","Feb","Mar"].map((m,i)=>{
            const barH = 18 + ((tr[i] || 0) / maxV) * 72;
            return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
              <div style="width:100%;max-width:34px;height:${barH}px;background:${i%2===0?"#134e4a":"#f59e0b"};border-radius:5px 5px 0 0"></div>
              <span style="font-size:10px;color:#78350f">${m}</span>
            </div>`;
          }).join("")}
        </div>
      </div>

      <div style="background:#fff;border:1px solid #fde68a;border-radius:10px;padding:12px;display:flex;align-items:center;gap:14px">
        <svg width="112" height="112" viewBox="0 0 112 112">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#134e4a" stroke-width="14" stroke-dasharray="${seg1} ${circ}" transform="rotate(-90 ${cx} ${cy})"/>
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f59e0b" stroke-width="14" stroke-dasharray="${seg2} ${circ}" stroke-dashoffset="${-seg1}" transform="rotate(-90 ${cx} ${cy})"/>
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#78350f" stroke-width="14" stroke-dasharray="${seg3} ${circ}" stroke-dashoffset="${-(seg1+seg2)}" transform="rotate(-90 ${cx} ${cy})"/>
        </svg>
        <div style="font-size:12px;line-height:1.7">
          <b style="display:block;font-size:13px;margin-bottom:4px">Flow Share</b>
          <div><span style="color:#134e4a;font-weight:700">■</span> Counter (${sp.counter}%)</div>
          <div><span style="color:#f59e0b;font-weight:700">■</span> Returns (${sp.returnAdj}%)</div>
          <div><span style="color:#78350f;font-weight:700">■</span> Stock In (${sp.stockBuy}%)</div>
        </div>
      </div>
    </div>
  </div>`;
}







