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
