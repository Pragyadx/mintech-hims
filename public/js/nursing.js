(() => {
  if (window.ArvionNursing) return;

  const KEYS = {
    vitals: 'arvion_nurse_vitals_v1',
    mar: 'arvion_nurse_mar_v1',
    notes: 'arvion_nurse_notes_v1',
    tasks: 'arvion_nurse_tasks_v1',
    labRequests: 'arvion_lab_requests_v1',
    pharmaRequests: 'arvion_pharma_requests_v1'
  };

  const read = (k, f = []) => {
    try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; }
    catch { return f; }
  };
  const write = (k, v) => {
    localStorage.setItem(k, JSON.stringify(v));
    window.dispatchEvent(new CustomEvent('arvion:dept-event', { detail: { key: k, value: v } }));
  };

  // Shared cross-department bridge for Superadmin, Admin, Lab, and Pharmacy
  const bus = window.ArvionDeptBus = window.ArvionDeptBus || {
    emit(type, payload) {
      const logKey = 'arvion_dept_bus_log_v1';
      const entry = { id: Date.now(), type, payload, at: new Date().toISOString() };
      const list = read(logKey, []);
      list.unshift(entry);
      write(logKey, list.slice(0, 200));
      window.dispatchEvent(new CustomEvent('arvion:dept-event', { detail: entry }));
    },
    on(handler) {
      window.addEventListener('arvion:dept-event', e => handler(e.detail));
    }
  };

  let activeTab = 'queue';
  let selectedPatient = null;

  const getPatients = () => {
    const adm = read('arvion_ipd_admissions_v1', []);
    return Array.isArray(adm) ? adm : [];
  };

  const getRole = () => (
    document.body.dataset.role ||
    localStorage.getItem('arvion_role') ||
    localStorage.getItem('role') ||
    'admin'
  ).toLowerCase();

  const canAccessNursing = () => /superadmin|super\s*admin|admin|nurse|nursing|doctor/.test(getRole());

  const mountNav = () => {
    if (document.getElementById('arvion-nursing-nav')) return null;
    const items = [...document.querySelectorAll('nav a, nav button, aside a, aside button, .sidebar a, .sidebar button, .nav-item')];
    const anchor = items.find(el => /pharmacy store|inpatient \(ipd\)|beds management/i.test((el.textContent || '').trim()));
    if (!anchor || !anchor.parentElement) return null;

    const navBtn = document.createElement(anchor.tagName.toLowerCase() === 'a' ? 'a' : 'button');
    navBtn.id = 'arvion-nursing-nav';
    navBtn.className = anchor.className.replace(/\bactive\b/g, '').trim();
    if (navBtn.tagName === 'BUTTON') navBtn.type = 'button';
    if (navBtn.tagName === 'A') navBtn.href = '#';
    navBtn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px">Nursing Station</span>`;
    anchor.after(navBtn);

    items.forEach(item => {
      if (item !== navBtn) item.addEventListener('click', () => {
        const host = document.getElementById('arvion-nursing-app');
        if (host) host.style.display = 'none';
      });
    });
    return navBtn;
  };

  const styles = () => `
    <style>
      #arvion-nursing-app{--t:#0f766e;--c:#f7f3ea;--w:#fffdf8;--b:#5c3d2e;--y:#eab308;color:var(--b);font-family:system-ui,sans-serif;padding:4px}
      #arvion-nursing-app .ns-top{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;background:var(--t);color:#fff;padding:12px 16px;border-radius:10px}
      #arvion-nursing-app .ns-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
      #arvion-nursing-app .ns-tab{border:1px solid #cbb9a1;background:var(--w);color:var(--b);padding:7px 14px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer}
      #arvion-nursing-app .ns-tab.on{background:var(--t);color:#fff;border-color:var(--t)}
      #arvion-nursing-app .ns-card{background:var(--w);border:1px solid #d6c7b2;border-radius:10px;padding:14px;margin-top:12px}
      #arvion-nursing-app .ns-h{font-size:13px;font-weight:700;color:var(--t);margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px dashed #cbb9a1;padding-bottom:6px}
      #arvion-nursing-app .ns-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px}
      #arvion-nursing-app label{display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:700;color:var(--b)}
      #arvion-nursing-app input,#arvion-nursing-app select,#arvion-nursing-app textarea{border:1px solid #cbb9a1;background:#fff;color:#1f2937;border-radius:6px;padding:6px 8px;font-size:12px}
      #arvion-nursing-app .ns-btn{border:1px solid transparent;border-radius:7px;padding:6px 12px;font-weight:700;cursor:pointer;font-size:12px}
      #arvion-nursing-app .ns-y{background:var(--y);color:#2b1d14}
      #arvion-nursing-app .ns-w{background:#fff;color:var(--t);border-color:#99f6e4}
      #arvion-nursing-app .ns-d{background:#fee2e2;color:#7f1d1d;border-color:#fca5a5}
      #arvion-nursing-app table{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}
      #arvion-nursing-app th,#arvion-nursing-app td{padding:8px;border-bottom:1px solid #e6dccb;text-align:left}
      #arvion-nursing-app th{background:var(--c);color:var(--t)}
      #arvion-nursing-app .ns-pill{background:var(--c);color:var(--b);padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700}
    </style>`;

  const render = host => {
    const patients = getPatients();
    const pKey = selectedPatient ? (selectedPatient.ipd || selectedPatient.name) : '';
    const byPt = list => pKey ? list.filter(x => x.pKey === pKey) : list;

    const vitals = byPt(read(KEYS.vitals));
    const mar = byPt(read(KEYS.mar));
    const notes = byPt(read(KEYS.notes));
    const tasks = byPt(read(KEYS.tasks));
    const labReqs = byPt(read(KEYS.labRequests));
    const pharmaReqs = byPt(read(KEYS.pharmaRequests));

    let body = '';
    if (activeTab === 'queue') {
      body = `
        <div class="ns-card">
          <div class="ns-h"><span>Ward Queue</span><span class="ns-pill">${patients.length} Patients</span></div>
          <div style="overflow:auto"><table><thead><tr><th>IPD</th><th>Patient</th><th>Age/Sex</th><th>Ward / Bed</th><th>Doctor</th><th>Chart</th></tr></thead><tbody>
            ${patients.length ? patients.map(p => `
              <tr><td><b>${p.ipd || '--'}</b></td><td><b>${p.name || '--'}</b></td><td>${p.age || '--'} / ${(p.gender || '-')[0]}</td>
              <td>${p.ward || ''} ${p.bed || '--'}</td><td>${p.doctor || '--'}</td>
              <td><button type="button" class="ns-btn ns-y" data-open="${p.id}">Open</button></td></tr>`).join('')
              : '<tr><td colspan="6" style="text-align:center;color:#78716c;padding:16px">No admitted patients yet.</td></tr>'}
          </tbody></table></div>
        </div>`;
    } else if (activeTab === 'vitals') {
      body = `
        <form class="ns-card" id="ns-f-vitals">
          <div class="ns-h">Vitals &amp; Intake/Output</div>
          <div class="ns-g">
            <label>BP<input name="bp" placeholder="120/80" required></label>
            <label>Pulse<input name="pulse" placeholder="76" required></label>
            <label>Temp (°F)<input name="temp" placeholder="98.6"></label>
            <label>SpO₂ (%)<input name="spo2" placeholder="99"></label>
            <label>Intake (mL)<input name="intake" type="number" value="0"></label>
            <label>Output (mL)<input name="output" type="number" value="0"></label>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:10px"><button type="submit" class="ns-btn ns-y">Save Vitals</button></div>
        </form>
        <div class="ns-card"><div class="ns-h">Recorded Vitals</div><div style="overflow:auto"><table><thead><tr><th>Time</th><th>Patient</th><th>BP</th><th>Pulse</th><th>Temp</th><th>SpO₂</th><th>I/O</th><th></th></tr></thead><tbody>
          ${vitals.length ? vitals.map(v => `<tr><td>${v.time}</td><td>${v.pName}</td><td>${v.bp}</td><td>${v.pulse}</td><td>${v.temp || '--'}</td><td>${v.spo2 || '--'}</td><td>${v.intake || 0}/${v.output || 0}</td><td><button type="button" class="ns-btn ns-d" data-del="vitals:${v.id}">Del</button></td></tr>`).join('')
            : '<tr><td colspan="8" style="text-align:center;color:#78716c;padding:14px">No vitals recorded yet.</td></tr>'}
        </tbody></table></div></div>`;
    } else if (activeTab === 'mar') {
      body = `
        <form class="ns-card" id="ns-f-mar">
          <div class="ns-h">Medication &amp; Infusion Administration</div>
          <div class="ns-g">
            <label>Medicine / Fluid *<input name="item" required></label>
            <label>Dose<input name="dose"></label>
            <label>Route<select name="route"><option>IV</option><option>PO</option><option>IM</option><option>Infusion</option></select></label>
            <label>Status<select name="status"><option>Given</option><option>Scheduled</option><option>Held</option></select></label>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:10px"><button type="submit" class="ns-btn ns-y">Save Entry</button></div>
        </form>
        <div class="ns-card"><div class="ns-h">Administration Log</div><div style="overflow:auto"><table><thead><tr><th>Time</th><th>Patient</th><th>Item</th><th>Dose</th><th>Route</th><th>Status</th><th></th></tr></thead><tbody>
          ${mar.length ? mar.map(m => `<tr><td>${m.time}</td><td>${m.pName}</td><td><b>${m.item}</b></td><td>${m.dose || '--'}</td><td>${m.route}</td><td>${m.status}</td><td><button type="button" class="ns-btn ns-d" data-del="mar:${m.id}">Del</button></td></tr>`).join('')
            : '<tr><td colspan="7" style="text-align:center;color:#78716c;padding:14px">No entries yet.</td></tr>'}
        </tbody></table></div></div>`;
    } else if (activeTab === 'orders') {
      body = `
        <div class="ns-g">
          <form class="ns-card" id="ns-f-lab">
            <div class="ns-h">Send Lab Request</div>
            <label>Test Name *<input name="test" placeholder="CBC, KFT, Blood Culture" required></label>
            <div style="display:flex;justify-content:flex-end;margin-top:10px"><button type="submit" class="ns-btn ns-y">Send to Lab</button></div>
          </form>
          <form class="ns-card" id="ns-f-pharma">
            <div class="ns-h">Send Pharmacy Indent</div>
            <label>Medicine / Consumable *<input name="medicine" placeholder="Normal Saline 500mL" required></label>
            <label style="margin-top:8px">Quantity<input name="qty" type="number" min="1" value="1"></label>
            <div style="display:flex;justify-content:flex-end;margin-top:10px"><button type="submit" class="ns-btn ns-y">Send to Pharmacy</button></div>
          </form>
        </div>
        <div class="ns-card">
          <div class="ns-h">Department Requests</div>
          <div style="overflow:auto"><table><thead><tr><th>Dept</th><th>Patient</th><th>Item</th><th>Status</th></tr></thead><tbody>
            ${[...labReqs.map(x => ({ dept: 'Lab', ...x, item: x.test })), ...pharmaReqs.map(x => ({ dept: 'Pharmacy', ...x, item: `${x.medicine} (x${x.qty || 1})` }))].map(r =>
              `<tr><td><b>${r.dept}</b></td><td>${r.pName}</td><td>${r.item}</td><td>${r.status || 'Open'}</td></tr>`
            ).join('') || '<tr><td colspan="4" style="text-align:center;color:#78716c;padding:14px">No requests sent yet.</td></tr>'}
          </tbody></table></div>
        </div>`;
    } else if (activeTab === 'notes') {
      body = `
        <form class="ns-card" id="ns-f-notes">
          <div class="ns-h">Shift Handover &amp; Care Tasks</div>
          <div class="ns-g">
            <label>Shift<select name="shift"><option>Morning</option><option>Evening</option><option>Night</option></select></label>
            <label>Task / Alert<input name="task" placeholder="Dressing / line check"></label>
          </div>
          <label style="margin-top:8px">Handover Note *<textarea name="note" rows="3" required></textarea></label>
          <div style="display:flex;justify-content:flex-end;margin-top:10px"><button type="submit" class="ns-btn ns-y">Save Note</button></div>
        </form>
        <div class="ns-card"><div class="ns-h">Notes &amp; Tasks</div>
          ${notes.map(n => `<div style="border-bottom:1px solid #e6dccb;padding:8px 0"><b>${n.shift}</b> • ${n.pName} <span style="font-size:11px;color:#78716c">(${n.time})</span><div>${n.note}</div>${n.task ? `<div style="font-size:11px;color:#0f766e">Task: ${n.task}</div>` : ''}</div>`).join('')
            || '<div style="text-align:center;color:#78716c;padding:14px">No notes yet.</div>'}
          ${tasks.length ? `<div style="margin-top:8px;font-size:12px">Open tasks: ${tasks.filter(t => !t.done).length} / ${tasks.length}</div>` : ''}
        </div>`;
    }

    const banner = selectedPatient
      ? `<span class="ns-pill">${selectedPatient.name} (${selectedPatient.ipd || '--'} • ${selectedPatient.bed || '--'})</span>`
      : `<span class="ns-pill">All Wards</span>`;

    host.innerHTML = `
      ${styles()}
      <div class="ns-top">
        <div><b>Nursing Station</b> <span style="opacity:.85;font-size:12px">• Role: ${getRole()}</span></div>
        <div style="display:flex;gap:8px;align-items:center">${banner}${selectedPatient ? '<button type="button" class="ns-btn ns-w" id="ns-all">All Patients</button>' : ''}</div>
      </div>
      <div class="ns-tabs">
        ${[['queue','Ward Queue'],['vitals','Vitals & I/O'],['mar','Medication & Infusion'],['orders','Lab & Pharmacy'],['notes','Handover Notes']].map(([k,l]) =>
          `<button type="button" class="ns-tab ${activeTab===k?'on':''}" data-tab="${k}">${l}</button>`
        ).join('')}
      </div>
      ${body}`;

    host.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { activeTab = b.dataset.tab; render(host); });
    const allBtn = host.querySelector('#ns-all');
    if (allBtn) allBtn.onclick = () => { selectedPatient = null; render(host); };
    host.querySelectorAll('[data-open]').forEach(b => b.onclick = () => {
      selectedPatient = getPatients().find(p => String(p.id) === b.dataset.open) || null;
      activeTab = 'vitals';
      render(host);
    });
    host.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      const [k, id] = b.dataset.del.split(':');
      write(KEYS[k], read(KEYS[k]).filter(x => String(x.id) !== id));
      render(host);
    });

    const ctx = () => ({
      id: Date.now(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pKey,
      pName: selectedPatient ? selectedPatient.name : 'General'
    });

    const bind = (sel, fn) => {
      const f = host.querySelector(sel);
      if (f) f.onsubmit = e => { e.preventDefault(); fn(Object.fromEntries(new FormData(f).entries()), ctx()); render(host); };
    };

    bind('#ns-f-vitals', (d, c) => write(KEYS.vitals, [{ ...c, ...d }, ...read(KEYS.vitals)]));
    bind('#ns-f-mar', (d, c) => write(KEYS.mar, [{ ...c, ...d }, ...read(KEYS.mar)]));
    bind('#ns-f-notes', (d, c) => {
      write(KEYS.notes, [{ ...c, ...d }, ...read(KEYS.notes)]);
      if (d.task) write(KEYS.tasks, [{ id: c.id + 1, pKey, pName: c.pName, title: d.task, done: false }, ...read(KEYS.tasks)]);
    });
    bind('#ns-f-lab', (d, c) => {
      const entry = { ...c, test: d.test, status: 'Requested', source: 'nursing' };
      write(KEYS.labRequests, [entry, ...read(KEYS.labRequests)]);
      bus.emit('nursing:lab-request', entry);
    });
    bind('#ns-f-pharma', (d, c) => {
      const entry = { ...c, medicine: d.medicine, qty: Number(d.qty || 1), status: 'Requested', source: 'nursing' };
      write(KEYS.pharmaRequests, [entry, ...read(KEYS.pharmaRequests)]);
      bus.emit('nursing:pharma-request', entry);
    });
  };

  const init = () => {
    if (!canAccessNursing()) return;
    const navBtn = mountNav();
    const ws = document.getElementById('app-workspace') || document.body;
    let host = document.getElementById('arvion-nursing-app');
    if (!host) {
      host = document.createElement('div');
      host.id = 'arvion-nursing-app';
      host.style.display = 'none';
      ws.appendChild(host);
    }
    if (navBtn && !navBtn._wired) {
      navBtn._wired = true;
      navBtn.addEventListener('click', e => {
        e.preventDefault();
        [...ws.children].forEach(ch => { if (ch !== host) ch.style.display = 'none'; });
        host.style.display = 'block';
        render(host);
      });
    }
  };

  bus.on(() => {
    const host = document.getElementById('arvion-nursing-app');
    if (host && host.style.display !== 'none') render(host);
  });

  window.ArvionNursing = { init, open: () => document.getElementById('arvion-nursing-nav')?.click() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
/* === ArvionHIMS: Nurse Appointments Module (3 Top Tabs) === */
(() => {
  const KEY = 'arvion_nurse_appts_v1';
  const CSS = `
    #arv-appt-wrap{--t:#0f5c5c;--td:#093d3d;--c:#fbf7ef;--cb:#efe7d6;--y:#d9a441;--b:#6e4b32;--bd:#e2d7c2;font-family:inherit;color:#223030;background:var(--c);min-height:82vh;padding:18px 22px;border-radius:12px}
    .aa-top{display:flex;gap:10px;border-bottom:2px solid var(--bd);padding-bottom:10px;margin-bottom:18px;flex-wrap:wrap}
    .aa-tab{border:1px solid var(--bd);background:#fff;color:var(--b);padding:9px 18px;border-radius:8px 8px 0 0;font-weight:600;cursor:pointer;font-size:13.5px}
    .aa-tab.active{background:var(--t);color:#fff;border-color:var(--t);box-shadow:0 -2px 0 var(--y) inset}
    .aa-card{background:#fff;border:1px solid var(--bd);border-radius:10px;padding:16px;margin-bottom:14px}
    .aa-h{margin:0 0 12px;font-size:14px;font-weight:700;color:var(--td);border-left:4px solid var(--y);padding-left:9px}
    .aa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:11px}
    .aa-f label{display:block;font-size:11.5px;font-weight:600;color:var(--b);margin-bottom:4px}
    .aa-f input,.aa-f select,.aa-f textarea{width:100%;padding:8px 10px;border:1px solid var(--bd);border-radius:7px;background:var(--c);font-size:13px;box-sizing:border-box}
    .aa-f textarea{min-height:64px;resize:vertical}
    .aa-btn{background:var(--t);color:#fff;border:0;padding:8px 15px;border-radius:7px;font-weight:600;cursor:pointer;font-size:13px}
    .aa-btn.sec{background:var(--cb);color:var(--b)}
    .aa-btn.warn{background:var(--y);color:#2b1e12}
    .aa-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px}
    .aa-tbl{width:100%;border-collapse:collapse;font-size:12.5px}
    .aa-tbl th{background:var(--td);color:#fff;text-align:left;padding:9px;font-weight:600}
    .aa-tbl td{padding:8px 9px;border-bottom:1px solid var(--bd);vertical-align:top}
    .aa-badge{display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;background:var(--cb);color:var(--b)}
    .aa-badge.ok{background:#d7f0eb;color:var(--td)}
    .aa-badge.wait{background:#faecc7;color:var(--b)}
    .aa-med{display:grid;grid-template-columns:1.2fr 1.6fr .9fr .9fr 1.5fr auto;gap:8px;margin-bottom:8px;align-items:end}
  `;

  const load = () => JSON.parse(localStorage.getItem(KEY) || '{"bookings":[],"rx":[]}');
  const save = (d) => localStorage.setItem(KEY, JSON.stringify(d));
  const today = () => new Date().toISOString().slice(0, 10);

  let activeTab = 'booking';

  function injectCSS() {
    if (document.getElementById('arv-appt-css')) return;
    const s = document.createElement('style');
    s.id = 'arv-appt-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function hostEl() {
    return document.querySelector('#tab-nurse-appointments, #nurse-appointments, #main-content, .content-area, main') || document.body;
  }

  function render() {
    injectCSS();
    const host = hostEl();
    let wrap = document.getElementById('arv-appt-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'arv-appt-wrap';
      host.innerHTML = '';
      host.appendChild(wrap);
    }

    const db = load();
    wrap.innerHTML = `
      <div class="aa-top">
        <button class="aa-tab ${activeTab === 'booking' ? 'active' : ''}" data-t="booking">1. Patient Booking</button>
        <button class="aa-tab ${activeTab === 'rx' ? 'active' : ''}" data-t="rx">2. Prescription &amp; Intake</button>
        <button class="aa-tab ${activeTab === 'report' ? 'active' : ''}" data-t="report">3. Summary Report</button>
      </div>
      <div id="aa-body"></div>
    `;

    wrap.querySelectorAll('.aa-tab').forEach(b => b.onclick = () => { activeTab = b.dataset.t; render(); });
    const body = wrap.querySelector('#aa-body');

    /* --- TAB 1: PATIENT BOOKING --- */
    if (activeTab === 'booking') {
      body.innerHTML = `
        <div class="aa-card">
          <div class="aa-h">New Appointment Slot</div>
          <div class="aa-grid">
            <div class="aa-f"><label>Visitor / Patient Name*</label><input id="bk-name" placeholder="Full name"></div>
            <div class="aa-f"><label>Contact Number*</label><input id="bk-phone" placeholder="10-digit mobile"></div>
            <div class="aa-f"><label>Visit Date</label><input id="bk-date" type="date" value="${today()}"></div>
            <div class="aa-f"><label>Visit Type</label><select id="bk-type"><option>Walk-In</option><option>Scheduled</option><option>Follow-Up</option></select></div>
            <div class="aa-f"><label>Consulting Unit</label><input id="bk-unit" placeholder="e.g. General OPD"></div>
          </div>
          <div class="aa-row">
            <button class="aa-btn" id="bk-save">Add Booking</button>
            <button class="aa-btn sec" id="bk-clear">Clear</button>
          </div>
        </div>
        <div class="aa-card">
          <div class="aa-h">Today's Booking Queue (${db.bookings.length})</div>
          <table class="aa-tbl">
            <thead><tr><th>ID</th><th>Patient</th><th>Contact</th><th>Date / Type</th><th>Unit</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${db.bookings.map((r, i) => `
                <tr>
                  <td><b>${r.id}</b></td><td>${r.name}</td><td>${r.phone}</td>
                  <td>${r.date}<br><span class="aa-badge">${r.type}</span></td>
                  <td>${r.unit || '-'}</td>
                  <td><span class="aa-badge ${r.status === 'Checked In' ? 'ok' : 'wait'}">${r.status}</span></td>
                  <td>
                    <button class="aa-btn sec" data-act="in" data-i="${i}">Check In</button>
                    <button class="aa-btn warn" data-act="rx" data-i="${i}">Intake</button>
                    <button class="aa-btn sec" data-act="del" data-i="${i}">&times;</button>
                  </td>
                </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:#7a6a58">No bookings added yet.</td></tr>'}
            </tbody>
          </table>
        </div>`;

      body.querySelector('#bk-save').onclick = () => {
        const name = body.querySelector('#bk-name').value.trim();
        const phone = body.querySelector('#bk-phone').value.trim();
        if (!name || !phone) return alert('Enter name and contact number.');
        db.bookings.unshift({
          id: 'BK-' + String(Date.now()).slice(-5),
          name, phone,
          date: body.querySelector('#bk-date').value || today(),
          type: body.querySelector('#bk-type').value,
          unit: body.querySelector('#bk-unit').value.trim(),
          status: 'Waiting'
        });
        save(db); render();
      };
      body.querySelector('#bk-clear').onclick = () => ['bk-name','bk-phone','bk-unit'].forEach(id => body.querySelector('#'+id).value = '');
      body.querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => {
        const i = +btn.dataset.i, act = btn.dataset.act;
        if (act === 'in') { db.bookings[i].status = 'Checked In'; save(db); render(); }
        if (act === 'del') { db.bookings.splice(i, 1); save(db); render(); }
        if (act === 'rx') {
          window.__arvIntakeSeed = db.bookings[i];
          activeTab = 'rx';
          render();
        }
      });
    }

    /* --- TAB 2: PRESCRIPTION & INTAKE --- */
    if (activeTab === 'rx') {
      const seed = window.__arvIntakeSeed || {};
      body.innerHTML = `
        <div class="aa-card">
          <div class="aa-h">Chief Concern &amp; Visit Date</div>
          <div class="aa-grid">
            <div class="aa-f" style="grid-column:span 2"><label>Primary Complaint*</label><input id="rx-comp" placeholder="Symptoms or reason for visit"></div>
            <div class="aa-f"><label>Assessment Date</label><input id="rx-date" type="date" value="${seed.date || today()}"></div>
          </div>
        </div>
        <div class="aa-card">
          <div class="aa-h">Patient Profile</div>
          <div class="aa-grid">
            <div class="aa-f"><label>Full Name*</label><input id="rx-name" value="${seed.name || ''}" placeholder="Patient name"></div>
            <div class="aa-f"><label>Mobile Number*</label><input id="rx-phone" value="${seed.phone || ''}" placeholder="10-digit mobile"></div>
            <div class="aa-f"><label>Gender*</label><select id="rx-gen"><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option></select></div>
            <div class="aa-f"><label>Date of Birth</label><input id="rx-dob" type="date"></div>
            <div class="aa-f"><label>Weight (kg)</label><input id="rx-wt" type="number" step="0.1" placeholder="e.g. 62"></div>
            <div class="aa-f"><label>Height (cm)</label><input id="rx-ht" type="number" placeholder="e.g. 165"></div>
            <div class="aa-f"><label>Email</label><input id="rx-email" type="email" placeholder="Optional"></div>
            <div class="aa-f"><label>Patient ID</label><input id="rx-pid" value="${seed.id || ''}" placeholder="Auto if blank"></div>
            <div class="aa-f"><label>Govt. ID / ABHA</label><input id="rx-gov" placeholder="Optional"></div>
          </div>
        </div>
        <div class="aa-card">
          <div class="aa-h">Clinical Notes &amp; Observations</div>
          <div class="aa-f"><textarea id="rx-notes" placeholder="Vitals summary, examination findings, nursing remarks..."></textarea></div>
        </div>
        <div class="aa-card">
          <div class="aa-h" style="display:flex;justify-content:space-between;align-items:center">
            <span>Medication Plan</span>
            <button class="aa-btn warn" id="rx-addmed" type="button">+ Add Line</button>
          </div>
          <div id="rx-meds"></div>
          <div class="aa-row">
            <button class="aa-btn" id="rx-save">Save Record</button>
            <button class="aa-btn sec" id="rx-reset">Reset Form</button>
          </div>
        </div>`;

      const medWrap = body.querySelector('#rx-meds');
      const addMed = () => {
        const d = document.createElement('div');
        d.className = 'aa-med';
        d.innerHTML = `
          <div class="aa-f"><label>Form</label><select class="m-type"><option value="">Select</option><option>Tablet</option><option>Capsule</option><option>Syrup</option><option>Injection</option><option>Topical</option></select></div>
          <div class="aa-f"><label>Medicine Name</label><input class="m-name" placeholder="Drug / strength"></div>
          <div class="aa-f"><label>Frequency</label><select class="m-freq"><option>OD</option><option>BD</option><option>TDS</option><option>SOS</option></select></div>
          <div class="aa-f"><label>Days</label><input class="m-dur" type="number" placeholder="5"></div>
          <div class="aa-f"><label>Directions</label><input class="m-inst" placeholder="After meals, etc."></div>
          <button class="aa-btn sec" type="button" onclick="this.parentElement.remove()">&times;</button>`;
        medWrap.appendChild(d);
      };
      addMed();
      body.querySelector('#rx-addmed').onclick = addMed;
      body.querySelector('#rx-reset').onclick = () => { window.__arvIntakeSeed = null; render(); };
      body.querySelector('#rx-save').onclick = () => {
        const name = body.querySelector('#rx-name').value.trim();
        const phone = body.querySelector('#rx-phone').value.trim();
        const comp = body.querySelector('#rx-comp').value.trim();
        const gen = body.querySelector('#rx-gen').value;
        if (!name || !phone || !comp || !gen) return alert('Fill Name, Mobile, Gender, and Complaint.');
        const meds = [...medWrap.querySelectorAll('.aa-med')].map(el => ({
          type: el.querySelector('.m-type').value,
          name: el.querySelector('.m-name').value.trim(),
          freq: el.querySelector('.m-freq').value,
          dur: el.querySelector('.m-dur').value,
          inst: el.querySelector('.m-inst').value.trim()
        })).filter(m => m.type || m.name);
        db.rx.unshift({
          pid: body.querySelector('#rx-pid').value.trim() || 'PT-' + String(Date.now()).slice(-5),
          date: body.querySelector('#rx-date').value || today(),
          name, phone, gen, comp,
          wt: body.querySelector('#rx-wt').value,
          ht: body.querySelector('#rx-ht').value,
          email: body.querySelector('#rx-email').value.trim(),
          gov: body.querySelector('#rx-gov').value.trim(),
          notes: body.querySelector('#rx-notes').value.trim(),
          meds
        });
        save(db);
        window.__arvIntakeSeed = null;
        alert('Intake & prescription saved.');
        activeTab = 'report';
        render();
      };
    }

    /* --- TAB 3: SUMMARY REPORT --- */
    if (activeTab === 'report') {
      body.innerHTML = `
        <div class="aa-card">
          <div class="aa-h">Filter Appointments &amp; Intake Records</div>
          <div class="aa-grid">
            <div class="aa-f"><label>From Date</label><input id="rp-from" type="date" value="${today()}"></div>
            <div class="aa-f"><label>To Date</label><input id="rp-to" type="date" value="${today()}"></div>
            <div class="aa-f"><label>Patient ID / Mobile</label><input id="rp-q" placeholder="Search ID or phone"></div>
            <div class="aa-f"><label>Record Type</label><select id="rp-type"><option value="all">All Records</option><option value="rx">Intake &amp; Rx</option><option value="bk">Bookings Only</option></select></div>
            <div class="aa-f"><label>Email Filter</label><input id="rp-email" placeholder="Optional email"></div>
          </div>
          <div class="aa-row">
            <button class="aa-btn" id="rp-show">Show Report</button>
            <button class="aa-btn sec" id="rp-all">Show All Dates</button>
          </div>
        </div>
        <div class="aa-card">
          <div class="aa-h">Results</div>
          <div id="rp-out"></div>
        </div>`;

      const run = (ignoreDates = false) => {
        const from = body.querySelector('#rp-from').value;
        const to = body.querySelector('#rp-to').value;
        const q = body.querySelector('#rp-q').value.trim().toLowerCase();
        const type = body.querySelector('#rp-type').value;
        const email = body.querySelector('#rp-email').value.trim().toLowerCase();

        const rows = [];
        if (type !== 'bk') db.rx.forEach(r => rows.push({ kind: 'Intake & Rx', id: r.pid, date: r.date, name: r.name, phone: r.phone, email: r.email || '', detail: `${r.comp}${r.meds?.length ? ' • ' + r.meds.map(m => m.name + ' (' + m.freq + ')').join(', ') : ''}` }));
        if (type !== 'rx') db.bookings.forEach(r => rows.push({ kind: 'Booking', id: r.id, date: r.date, name: r.name, phone: r.phone, email: '', detail: `${r.type} • ${r.status}${r.unit ? ' • ' + r.unit : ''}` }));

        const filtered = rows.filter(r => {
          if (!ignoreDates && from && r.date < from) return false;
          if (!ignoreDates && to && r.date > to) return false;
          if (q && !(r.id.toLowerCase().includes(q) || r.phone.includes(q) || r.name.toLowerCase().includes(q))) return false;
          if (email && !r.email.toLowerCase().includes(email)) return false;
          return true;
        });

        body.querySelector('#rp-out').innerHTML = `
          <table class="aa-tbl">
            <thead><tr><th>Date</th><th>ID</th><th>Category</th><th>Patient</th><th>Mobile</th><th>Summary</th></tr></thead>
            <tbody>
              ${filtered.map(r => `<tr><td>${r.date}</td><td><b>${r.id}</b></td><td><span class="aa-badge ${r.kind === 'Intake & Rx' ? 'ok' : 'wait'}">${r.kind}</span></td><td>${r.name}</td><td>${r.phone}</td><td>${r.detail}</td></tr>`).join('') || '<tr><td colspan="6" style="text-align:center;color:#7a6a58">No matching records found.</td></tr>'}
            </tbody>
          </table>`;
      };

      body.querySelector('#rp-show').onclick = () => run(false);
      body.querySelector('#rp-all').onclick = () => run(true);
      run(true);
    }
  }

  window.ArvionAppointments = { open: (tab) => { if (tab) activeTab = tab; render(); } };

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab="nurse-appointments"], .nav-btn');
    if (btn && (btn.dataset.tab === 'nurse-appointments' || /appointments/i.test(btn.textContent))) {
      setTimeout(() => render(), 60);
    }
  });
})();
/* === ArvionHIMS: Nurse Ambulance Dispatch (2 Top Tabs) === */
(() => {
  const KEY = 'arvion_nurse_amb_v1';
  const CSS = `
    #arv-amb-wrap{--t:#0f5c5c;--td:#093d3d;--c:#fbf7ef;--cb:#efe7d6;--y:#d9a441;--b:#6e4b32;--bd:#e2d7c2;color:#223030;background:var(--c);min-height:82vh;padding:18px 22px;border-radius:12px}
    .ad-top{display:flex;gap:10px;border-bottom:2px solid var(--bd);padding-bottom:10px;margin-bottom:18px;flex-wrap:wrap}
    .ad-tab{border:1px solid var(--bd);background:#fff;color:var(--b);padding:9px 18px;border-radius:8px 8px 0 0;font-weight:600;cursor:pointer;font-size:13.5px}
    .ad-tab.active{background:var(--t);color:#fff;border-color:var(--t);box-shadow:0 -2px 0 var(--y) inset}
    .ad-grid2{display:grid;grid-template-columns:1.85fr 1fr;gap:14px;align-items:start}
    @media(max-width:960px){.ad-grid2{grid-template-columns:1fr}}
    .ad-card{background:#fff;border:1px solid var(--bd);border-radius:10px;padding:15px;margin-bottom:13px}
    .ad-h{margin:0 0 11px;font-size:13.5px;font-weight:700;color:var(--td);border-left:4px solid var(--y);padding-left:9px;display:flex;justify-content:space-between;align-items:center}
    .ad-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
    .ad-f label{display:block;font-size:11px;font-weight:700;color:var(--b);margin-bottom:4px}
    .ad-f input,.ad-f select{width:100%;padding:7px 9px;border:1px solid var(--bd);border-radius:7px;background:var(--c);font-size:12.5px;box-sizing:border-box}
    .ad-btn{background:var(--t);color:#fff;border:0;padding:8px 14px;border-radius:7px;font-weight:600;cursor:pointer;font-size:12.5px}
    .ad-btn.sec{background:var(--cb);color:var(--b)}
    .ad-btn.warn{background:var(--y);color:#2b1e12}
    .ad-fleet{display:flex;flex-direction:column;gap:7px}
    .ad-unit{border:1px solid var(--bd);background:var(--c);border-radius:8px;padding:8px 10px;cursor:pointer;text-align:left;display:flex;justify-content:space-between;align-items:center;font-size:12px}
    .ad-unit.on{border-color:var(--t);background:#e3f2ef;font-weight:700;color:var(--td)}
    .ad-tbl{width:100%;border-collapse:collapse;font-size:12px}
    .ad-tbl th{background:var(--td);color:#fff;text-align:left;padding:8px}
    .ad-tbl td{padding:8px;border-bottom:1px solid var(--bd);vertical-align:top}
    .ad-pill{display:inline-block;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:700}
    .ad-pill.open{background:#d7f0eb;color:var(--td)}
    .ad-pill.off{background:#f7dcd8;color:#7a261d}
    .ad-tot{background:var(--td);color:#fff;border-radius:9px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;margin-top:10px}
    .ad-tot b{color:#f6d37a;font-size:17px}
  `;

    const FLEET = [
    { unit: 'ALS-01', label: 'ICU / ALS Van', reg: '', rate: 0 },
    { unit: 'BLS-02', label: 'Oxygen / BLS Van', reg: '', rate: 0 },
    { unit: 'TRV-03', label: 'Patient Cruiser', reg: '', rate: 0 },
    { unit: 'NEO-04', label: 'Transfer Shuttle', reg: '', rate: 0 }
  ];

  const load = () => JSON.parse(localStorage.getItem(KEY) || '[]');
  const save = (rows) => localStorage.setItem(KEY, JSON.stringify(rows));
  const today = () => new Date().toISOString().slice(0, 10);

  let tab = 'log';
  let selUnit = FLEET[0];

  function css() {
    if (document.getElementById('arv-amb-css')) return;
    const el = document.createElement('style');
    el.id = 'arv-amb-css';
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  function host() {
    return document.getElementById('arvion-nursing-app') ||
      document.querySelector('#tab-nurse-ambulance, #nurse-ambulance, main') ||
      document.body;
  }

  function render() {
    css();
    const root = host();
    let wrap = document.getElementById('arv-amb-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'arv-amb-wrap';
      root.innerHTML = '';
      root.appendChild(wrap);
    }

    const rows = load();
    wrap.innerHTML = `
      <div class="ad-top">
        <button class="ad-tab ${tab === 'log' ? 'active' : ''}" data-t="log">1. Dispatch Log</button>
        <button class="ad-tab ${tab === 'new' ? 'active' : ''}" data-t="new">2. New Dispatch</button>
      </div>
      <div id="ad-body"></div>
    `;
    wrap.querySelectorAll('.ad-tab').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
    const body = wrap.querySelector('#ad-body');

    /* --- TAB 1: DISPATCH LOG --- */
    if (tab === 'log') {
      body.innerHTML = `
        <div class="ad-card">
          <div class="ad-h">
            <span>Ambulance Movement Log (${rows.length})</span>
            <div style="display:flex;gap:8px;align-items:center">
              <input id="ad-q" placeholder="Filter patient, unit, plate..." style="padding:6px 10px;border:1px solid var(--bd);border-radius:7px;background:var(--c);font-size:12px">
              <button class="ad-btn warn" id="ad-go-new">+ New Dispatch</button>
            </div>
          </div>
          <div style="overflow:auto">
            <table class="ad-tbl">
              <thead><tr><th>Ref</th><th>Date</th><th>Patient &amp; Phone</th><th>Unit / Plate</th><th>Route</th><th>KM</th><th>Fare</th><th>Status</th><th>Action</th></tr></thead>
              <tbody id="ad-rows"></tbody>
            </table>
          </div>
        </div>`;
      body.querySelector('#ad-go-new').onclick = () => { tab = 'new'; render(); };

      const draw = () => {
        const q = (body.querySelector('#ad-q').value || '').trim().toLowerCase();
        const list = rows.filter(r => !q || [r.id, r.patient, r.phone, r.unit, r.reg, r.pickup, r.drop].join(' ').toLowerCase().includes(q));
        body.querySelector('#ad-rows').innerHTML = list.map(r => {
          const idx = rows.indexOf(r);
          const active = r.status === 'Active';
          return `<tr>
            <td><b>${r.id}</b></td>
            <td>${r.date}</td>
            <td>${r.patient}<br><span style="color:#6e4b32">${r.phone}</span></td>
            <td>${r.unit}<br><span style="color:#6e4b32">${r.reg}</span></td>
            <td>${r.pickup} &rarr; ${r.drop}</td>
            <td>${r.km}</td>
            <td><b>&#8377;${r.total}</b><br><span style="font-size:10.5px;color:#6e4b32">${r.mode}</span></td>
            <td><span class="ad-pill ${active ? 'open' : 'off'}">${r.status}</span></td>
            <td>
              <button class="ad-btn sec" data-act="toggle" data-i="${idx}">${active ? 'Cancel' : 'Reopen'}</button>
              <button class="ad-btn sec" data-act="del" data-i="${idx}">&times;</button>
            </td>
          </tr>`;
        }).join('') || '<tr><td colspan="9" style="text-align:center;color:#7a6a58">No dispatches logged yet.</td></tr>';

        body.querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => {
          const i = +btn.dataset.i;
          if (btn.dataset.act === 'toggle') rows[i].status = rows[i].status === 'Active' ? 'Cancelled' : 'Active';
          if (btn.dataset.act === 'del') rows.splice(i, 1);
          save(rows); draw();
        });
      };
      body.querySelector('#ad-q').oninput = draw;
      draw();
    }

    /* --- TAB 2: NEW DISPATCH --- */
    if (tab === 'new') {
      body.innerHTML = `
        <div class="ad-grid2">
          <div>
            <div class="ad-card">
              <div class="ad-h">Fare &amp; Distance Calculator</div>
                            <div class="ad-row">
                <div class="ad-f"><label>Rate / KM (&#8377;)</label><input id="f-rate" type="number" value="0"></div>
                <div class="ad-f"><label>Distance (KM)</label><input id="f-km" type="number" value="0"></div>
                <div class="ad-f"><label>Base / Waiting (&#8377;)</label><input id="f-base" type="number" value="0"></div>
                <div class="ad-f"><label>Toll / Parking (&#8377;)</label><input id="f-toll" type="number" value="0"></div>
                <div class="ad-f"><label>Discount (&#8377;)</label><input id="f-disc" type="number" value="0"></div>
                <div class="ad-f"><label>Tax (%)</label><input id="f-tax" type="number" value="0"></div>
              </div>
              <div class="ad-tot">
                <span>Estimated Total (Paid: <strong id="f-paid-lbl">&#8377;0</strong> &bull; Due: <strong id="f-due-lbl">&#8377;0</strong>)</span>
                <b id="f-total">&#8377;0</b>
              </div>
            </div>

            <div class="ad-card">
              <div class="ad-h">Patient, Route &amp; Crew Details</div>
              <div class="ad-row">
                <div class="ad-f"><label>Patient Name*</label><input id="d-pat" placeholder="Full name"></div>
                <div class="ad-f"><label>Mobile*</label><input id="d-ph" placeholder="10-digit number"></div>
                <div class="ad-f"><label>Dispatch Date</label><input id="d-dt" type="date" value="${today()}"></div>
                <div class="ad-f"><label>Pickup Point*</label><input id="d-from" placeholder="Ward / address"></div>
                <div class="ad-f"><label>Drop Destination*</label><input id="d-to" placeholder="Hospital / referral"></div>
                <div class="ad-f"><label>Driver Name</label><input id="d-drv" placeholder="Assigned pilot"></div>
                <div class="ad-f"><label>Driver Phone</label><input id="d-dph" placeholder="Contact"></div>
                <div class="ad-f"><label>Vehicle Reg.</label><input id="d-reg" placeholder="Enter vehicle no." value=""></div>
              </div>
            </div>

            <div class="ad-card">
              <div class="ad-h">Settlement &amp; Dispatch</div>
              <div class="ad-row">
                <div class="ad-f"><label>Payment Mode</label>
                  <select id="p-mode">
                    <option>Cash</option><option>UPI</option><option>Card</option>
                    <option>Online</option><option>Credit</option><option>Ayushman / Scheme</option>
                  </select>
                </div>
                <div class="ad-f"><label>Txn / Ref ID</label><input id="p-ref" placeholder="Optional"></div>
                <div class="ad-f"><label>Amount Collected (&#8377;)</label><input id="p-paid" type="number" value="0"></div>
              </div>
              <div style="display:flex;gap:10px;margin-top:12px">
                <button class="ad-btn" id="d-save">Confirm Dispatch</button>
                <button class="ad-btn sec" id="d-clr">Reset</button>
              </div>
            </div>
          </div>

          <div>
                        <div class="ad-card">
              <div class="ad-h">Available Ambulances</div>
              <div class="ad-fleet">
                ${FLEET.map(u => `
                  <button type="button" class="ad-unit ${u.unit === selUnit.unit ? 'on' : ''}" data-u="${u.unit}">
                    <span><b>${u.unit}</b> &bull; ${u.label}</span>
                    <span>&#8377;${u.rate}/km</span>
                  </button>`).join('')}
              </div>
            </div>

            <div class="ad-card">
              <div class="ad-h">Recent Invoices</div>
              <table class="ad-tbl">
                <thead><tr><th>Date</th><th>Total</th><th>Paid</th><th>Due</th></tr></thead>
                <tbody>
                  ${rows.slice(0, 6).map(r => `<tr><td>${r.date}</td><td>&#8377;${r.total}</td><td>&#8377;${r.paid}</td><td>&#8377;${Math.max(0, r.total - r.paid)}</td></tr>`).join('') || '<tr><td colspan="4" style="text-align:center;color:#7a6a58">No entries yet.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>`;

      const calc = () => {
        const n = (id) => Math.max(0, parseFloat(body.querySelector('#' + id).value) || 0);
        const sub = n('f-rate') * n('f-km') + n('f-base') + n('f-toll') - n('f-disc');
        const total = Math.round(Math.max(0, sub) * (1 + n('f-tax') / 100));
        const paid = n('p-paid');
        body.querySelector('#f-total').textContent = '\u20B9' + total;
        body.querySelector('#f-paid-lbl').textContent = '\u20B9' + paid;
        body.querySelector('#f-due-lbl').textContent = '\u20B9' + Math.max(0, total - paid);
        return total;
      };
      ['f-rate','f-km','f-base','f-toll','f-disc','f-tax','p-paid'].forEach(id => body.querySelector('#' + id).oninput = calc);
      calc();

      body.querySelectorAll('[data-u]').forEach(btn => btn.onclick = () => {
        selUnit = FLEET.find(x => x.unit === btn.dataset.u) || FLEET[0];
        body.querySelector('#f-rate').value = selUnit.rate;
        body.querySelector('#d-reg').value = selUnit.reg;
        render();
      });

      body.querySelector('#d-clr').onclick = () => { tab = 'new'; render(); };
      body.querySelector('#d-save').onclick = () => {
        const patient = body.querySelector('#d-pat').value.trim();
        const phone = body.querySelector('#d-ph').value.trim();
        const pickup = body.querySelector('#d-from').value.trim();
        const drop = body.querySelector('#d-to').value.trim();
        if (!patient || !phone || !pickup || !drop) return alert('Enter patient, mobile, pickup, and drop.');
        const total = calc();
        rows.unshift({
          id: 'AMB-' + String(Date.now()).slice(-5),
          date: body.querySelector('#d-dt').value || today(),
          patient, phone, pickup, drop,
          km: body.querySelector('#f-km').value || 0,
          unit: selUnit.unit,
          reg: body.querySelector('#d-reg').value.trim() || selUnit.reg,
          driver: body.querySelector('#d-drv').value.trim(),
          mode: body.querySelector('#p-mode').value,
          paid: Math.max(0, parseFloat(body.querySelector('#p-paid').value) || 0),
          total,
          status: 'Active'
        });
        save(rows);
        tab = 'log';
        render();
      };
    }
  }

  window.ArvionAmbulance = { open: (t) => { if (t) tab = t; render(); } };
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab="nurse-ambulance"], .nav-btn');
    if (btn && (btn.dataset.tab === 'nurse-ambulance' || /ambulance/i.test(btn.textContent))) {
      setTimeout(() => render(), 60);
    }
  });
})();
/* === ArvionHIMS: Nurse IPD Patients (Admin IPD Sync + Top Tabs) === */
(() => {
  const LOCAL_KEY = 'arvion_ipd_patients_v1';
  const CSS = `
    #arv-ipd-wrap{--t:#0f5c5c;--td:#093d3d;--c:#fbf7ef;--cb:#efe7d6;--y:#d9a441;--b:#6e4b32;--bd:#e2d7c2;color:#223030;background:var(--c);min-height:82vh;padding:18px 22px;border-radius:12px}
    .ip-top{display:flex;gap:10px;align-items:center;border-bottom:2px solid var(--bd);padding-bottom:10px;margin-bottom:16px;flex-wrap:wrap}
    .ip-tab{border:1px solid var(--bd);background:#fff;color:var(--b);padding:9px 18px;border-radius:8px 8px 0 0;font-weight:600;cursor:pointer;font-size:13.5px}
    .ip-tab.active{background:var(--t);color:#fff;border-color:var(--t);box-shadow:0 -2px 0 var(--y) inset}
    .ip-actions{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
    .ip-card{background:#fff;border:1px solid var(--bd);border-radius:10px;padding:15px;margin-bottom:14px}
    .ip-h{margin:0 0 11px;font-size:13.5px;font-weight:700;color:var(--td);border-left:4px solid var(--y);padding-left:9px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
    .ip-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
    .ip-f label{display:block;font-size:11px;font-weight:700;color:var(--b);margin-bottom:4px}
    .ip-f input,.ip-f select{width:100%;padding:7px 9px;border:1px solid var(--bd);border-radius:7px;background:var(--c);font-size:12.5px;box-sizing:border-box}
    .ip-btn{background:var(--t);color:#fff;border:0;padding:8px 14px;border-radius:7px;font-weight:600;cursor:pointer;font-size:12.5px}
    .ip-btn.warn{background:var(--y);color:#2b1e12}
    .ip-btn.sec{background:var(--cb);color:var(--b)}
    .ip-tbl{width:100%;border-collapse:collapse;font-size:12px}
    .ip-tbl th{background:var(--td);color:#fff;text-align:left;padding:8px}
    .ip-tbl td{padding:8px;border-bottom:1px solid var(--bd);vertical-align:top}
    .ip-tag{display:inline-block;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:700;background:#faecc7;color:var(--b)}
    .ip-tag.ad{background:#d7f0eb;color:var(--td)}
    .ip-note{font-size:12px;color:var(--b);margin-bottom:10px}
  `;

  let tab = 'active';
  let cache = [];
  let sourceLabel = 'Local';

  const css = () => {
    if (document.getElementById('arv-ipd-css')) return;
    const s = document.createElement('style');
    s.id = 'arv-ipd-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  const host = () =>
    document.getElementById('arvion-nursing-app') ||
    document.querySelector('#tab-nurse-ipd, #nurse-ipd, main') ||
    document.body;

  const token = () =>
    localStorage.getItem('arvion_token') ||
    localStorage.getItem('token') ||
    '';

  const readLocal = () => {
    for (const k of [LOCAL_KEY, 'arvion_admin_ipd_v1', 'arvion_ipd_v1']) {
      try {
        const raw = JSON.parse(localStorage.getItem(k) || 'null');
        if (Array.isArray(raw)) return raw;
        if (raw && Array.isArray(raw.patients)) return raw.patients;
      } catch (_) {}
    }
    return [];
  };

  const writeLocal = (list) => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  };

  const norm = (p, i) => ({
    _id: p._id || p.id || ('IPD-' + (i + 1)),
    name: p.patientName || p.name || '',
    pid: p.patientId || p.uhid || p.code || '',
    gender: p.gender || '',
    phone: p.mobile || p.phone || p.contact || '',
    doctor: p.consultant || p.doctorName || p.doctor || '',
    ward: p.ward || p.wardName || '',
    bed: p.bed || p.bedNumber || p.bedLabel || '',
    admittedAt: p.admissionDate || p.admittedAt || p.createdAt || '',
    scheme: p.panel || p.scheme || p.tpa || '',
    status: /discharg/i.test(String(p.status || (p.discharged ? 'Discharged' : 'Admitted'))) ? 'Discharged' : 'Admitted'
  });

  async function fetchAdminIpd() {
    const headers = token() ? { Authorization: 'Bearer ' + token() } : {};
    const endpoints = ['/api/ipd/patients', '/api/ipd', '/api/admin/ipd'];
    for (const url of endpoints) {
      try {
        const r = await fetch(url, { headers });
        if (!r.ok) continue;
        const data = await r.json();
        const arr = Array.isArray(data) ? data : (data.patients || data.data || data.records || []);
        if (Array.isArray(arr)) {
          cache = arr.map(norm);
          sourceLabel = 'Admin IPD API';
          writeLocal(cache);
          return;
        }
      } catch (_) {}
    }
    cache = readLocal().map(norm);
    sourceLabel = 'Saved Cache';
  }

  async function postAdminIpd(payload) {
    const headers = {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: 'Bearer ' + token() } : {})
    };
    const endpoints = ['/api/ipd/patients', '/api/ipd', '/api/admin/ipd'];
    for (const url of endpoints) {
      try {
        const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) });
        if (r.ok) {
          await fetchAdminIpd();
          return true;
        }
      } catch (_) {}
    }
    const next = [norm({ ...payload, status: 'Admitted', admissionDate: new Date().toISOString().slice(0, 16).replace('T', ' ') }, cache.length), ...cache];
    cache = next;
    sourceLabel = 'Saved Cache';
    writeLocal(cache);
    return false;
  }

  async function markDischarged(row) {
    const headers = {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: 'Bearer ' + token() } : {})
    };
    const id = encodeURIComponent(row._id);
    const calls = [
      ['/api/ipd/patients/' + id + '/discharge', 'PATCH'],
      ['/api/ipd/' + id + '/discharge', 'PATCH'],
      ['/api/ipd/patients/' + id, 'PATCH']
    ];
    let synced = false;
    for (const [url, method] of calls) {
      try {
        const r = await fetch(url, { method, headers, body: JSON.stringify({ status: 'Discharged' }) });
        if (r.ok) { synced = true; break; }
      } catch (_) {}
    }
    if (synced) {
      await fetchAdminIpd();
    } else {
      cache = cache.map(x => x._id === row._id ? { ...x, status: 'Discharged' } : x);
      writeLocal(cache);
    }
  }

  async function render() {
    css();
    const root = host();
    let wrap = document.getElementById('arv-ipd-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'arv-ipd-wrap';
      root.innerHTML = '';
      root.appendChild(wrap);
    }

    await fetchAdminIpd();

    wrap.innerHTML = `
      <div class="ip-top">
        <button class="ip-tab ${tab === 'active' ? 'active' : ''}" data-t="active">Admitted Patients</button>
        <button class="ip-tab ${tab === 'discharged' ? 'active' : ''}" data-t="discharged">Discharged List</button>
        <button class="ip-tab ${tab === 'add' ? 'active' : ''}" data-t="add">Add Patient</button>
        <div class="ip-actions">
          <button class="ip-btn sec" id="ip-refresh">Refresh</button>
          <button class="ip-btn warn" id="ip-quick-add">+ Add Patient</button>
        </div>
      </div>
      <div id="ip-body"></div>
    `;

    wrap.querySelectorAll('.ip-tab').forEach(b => { b.onclick = () => { tab = b.dataset.t; render(); }; });
    wrap.querySelector('#ip-refresh').onclick = () => render();
    wrap.querySelector('#ip-quick-add').onclick = () => { tab = 'add'; render(); };

    const body = wrap.querySelector('#ip-body');

    if (tab === 'add') {
      body.innerHTML = `
        <div class="ip-card">
          <div class="ip-h"><span>Admit IPD Patient</span><span class="ip-tag ad">${sourceLabel}</span></div>
          <div class="ip-grid">
            <div class="ip-f"><label>Patient Name*</label><input id="ip-name" placeholder="Full name"></div>
            <div class="ip-f"><label>Patient ID</label><input id="ip-pid" placeholder="Auto if blank"></div>
            <div class="ip-f"><label>Gender*</label><select id="ip-gen"><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
            <div class="ip-f"><label>Mobile Number*</label><input id="ip-phone" placeholder="10-digit number"></div>
            <div class="ip-f"><label>Consultant</label><input id="ip-doc" placeholder="Doctor name"></div>
            <div class="ip-f"><label>Ward</label><input id="ip-ward" placeholder="e.g. General Ward"></div>
            <div class="ip-f"><label>Bed</label><input id="ip-bed" placeholder="e.g. Bed 04"></div>
            <div class="ip-f"><label>Panel / Scheme</label><input id="ip-scheme" placeholder="Optional"></div>
          </div>
          <div style="display:flex;gap:10px;margin-top:12px">
            <button class="ip-btn" id="ip-save">Save Admission</button>
            <button class="ip-btn sec" id="ip-cancel">Cancel</button>
          </div>
        </div>`;

      body.querySelector('#ip-cancel').onclick = () => { tab = 'active'; render(); };
      body.querySelector('#ip-save').onclick = async () => {
        const name = body.querySelector('#ip-name').value.trim();
        const gender = body.querySelector('#ip-gen').value;
        const phone = body.querySelector('#ip-phone').value.trim();
        if (!name || !gender || !phone) return alert('Enter patient name, gender, and mobile number.');
        await postAdminIpd({
          patientName: name,
          patientId: body.querySelector('#ip-pid').value.trim() || ('IP-' + String(Date.now()).slice(-5)),
          gender,
          mobile: phone,
          consultant: body.querySelector('#ip-doc').value.trim(),
          ward: body.querySelector('#ip-ward').value.trim(),
          bed: body.querySelector('#ip-bed').value.trim(),
          panel: body.querySelector('#ip-scheme').value.trim(),
          status: 'Admitted'
        });
        tab = 'active';
        render();
      };
      return;
    }

    const wantDischarged = tab === 'discharged';
    const rows = cache.filter(r => wantDischarged ? r.status === 'Discharged' : r.status !== 'Discharged');

    body.innerHTML = `
      <div class="ip-card">
        <div class="ip-h">
          <span>${wantDischarged ? 'Discharged Patients' : 'IPD - In Patient'} (${rows.length})</span>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="ip-tag ad">${sourceLabel}</span>
            <input id="ip-q" placeholder="Search name, ID, bed..." style="padding:6px 10px;border:1px solid var(--bd);border-radius:7px;background:var(--c);font-size:12px">
          </div>
        </div>
        <div class="ip-note">Records reflect Admin IPD admissions; if your backend route differs, update the endpoints list inside ArvionNurseIpd.</div>
        <div style="overflow:auto">
          <table class="ip-tbl">
            <thead>
              <tr>
                <th>Patient Name</th><th>Patient ID</th><th>Gender</th><th>Mobile</th>
                <th>Consultant</th><th>Ward / Bed</th><th>Admission Date</th><th>Panel</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody id="ip-rows"></tbody>
          </table>
        </div>
      </div>`;

    const draw = () => {
      const q = (body.querySelector('#ip-q').value || '').trim().toLowerCase();
      const filtered = rows.filter(r => !q || [r.name, r.pid, r.phone, r.doctor, r.ward, r.bed].join(' ').toLowerCase().includes(q));
      body.querySelector('#ip-rows').innerHTML = filtered.map(r => `
        <tr>
          <td><b>${r.name || '-'}</b></td>
          <td>${r.pid || '-'}</td>
          <td>${r.gender || '-'}</td>
          <td>${r.phone || '-'}</td>
          <td>${r.doctor || '-'}</td>
          <td>${[r.ward, r.bed].filter(Boolean).join(' - ') || '-'}</td>
          <td>${r.admittedAt || '-'}</td>
          <td>${r.scheme ? `<span class="ip-tag">${r.scheme}</span>` : '-'}</td>
          <td><span class="ip-tag ${r.status === 'Admitted' ? 'ad' : ''}">${r.status}</span></td>
          <td>${r.status === 'Admitted' ? `<button class="ip-btn sec" data-dis="${r._id}">Discharge</button>` : '-'}</td>
        </tr>
      `).join('') || '<tr><td colspan="10" style="text-align:center;color:#7a6a58">No IPD records found yet.</td></tr>';

      body.querySelectorAll('[data-dis]').forEach(btn => btn.onclick = async () => {
        const target = cache.find(x => String(x._id) === String(btn.dataset.dis));
        if (!target) return;
        await markDischarged(target);
        render();
      });
    };

    body.querySelector('#ip-q').oninput = draw;
    draw();
  }

  window.ArvionNurseIpd = { open: (t) => { if (t) tab = t; render(); } };
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab="nurse-ipd"], .nav-btn');
    if (btn && (btn.dataset.tab === 'nurse-ipd' || /\bipd\b/i.test(btn.textContent))) {
      setTimeout(() => render(), 60);
    }
  });
})();
