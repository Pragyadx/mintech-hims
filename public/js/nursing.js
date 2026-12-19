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
