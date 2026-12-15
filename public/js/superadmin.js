window.openSaOpsTab = function(key, btn) {
    document.querySelectorAll('.sa-ops-pane').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.sa-ops-tab').forEach(b => b.classList.remove('active'));
    const pane = document.getElementById('sa-ops-' + key);
    if (pane) pane.style.display = 'block';
    if (btn) btn.classList.add('active');
  };
  let saDoctors = JSON.parse(localStorage.getItem('arvion_doctors') || '[]');
  const sadIds = ['fname','lname','dname','mobile','alt-phone','gender','dob','lang','addr','locality','city','state','spec','expertise','ptype','desig','exp','reg','hpr','keywords','stmt','notes','ug','ug-inst','pg','pg-inst','other-edu','email','pass','cpass'];

  window.renderSaDoctors = function() {
    const tb = document.getElementById('sa-doc-tbody');
    document.getElementById('sa-doc-count').textContent = saDoctors.length + ' Doctor' + (saDoctors.length === 1 ? '' : 's');
    if (!tb) return;
    tb.innerHTML = saDoctors.length ? saDoctors.map((d, i) => `
      <tr style="border-bottom:1px solid #e2e0d8;">
        <td style="padding:8px 10px;font-weight:700;color:#134e4a;">${d.dname}<div style="font-size:11px;color:#64748b;font-weight:400;">${d.ug}${d.pg ? ' • '+d.pg : ''} (${d.exp}y)</div></td>
        <td style="padding:8px 10px;">${d.spec}<div style="font-size:11px;color:#64748b;">${d.desig || d.ptype}</div></td>
        <td style="padding:8px 10px;">${d.reg || '-'}<div style="font-size:11px;color:#0f766e;">${d.hpr || ''}</div></td>
        <td style="padding:8px 10px;">${d.mobile}<div style="font-size:11px;color:#64748b;">${d.email}</div></td>
        <td style="padding:8px 10px;"><span style="background:${d.emerg==='Yes'?'#dcfce7':'#f1f5f9'};color:${d.emerg==='Yes'?'#166534':'#475569'};padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;">${d.emerg}</span></td>
        <td style="padding:8px 10px;"><button type="button" onclick="editSaDoctor(${i})" style="background:#f8f7f3;border:1px solid #134e4a;color:#134e4a;padding:3px 9px;border-radius:5px;font-size:11.5px;cursor:pointer;"><i class="fa-solid fa-pen"></i> Edit</button></td>
      </tr>`).join('') : '<tr><td colspan="6" style="padding:14px;text-align:center;color:#64748b;">No clinicians registered yet. Add one below.</td></tr>';
  };

  window.saveSaDoctor = function(e) {
    e.preventDefault();
    const pass = document.getElementById('sad-pass').value;
    if (pass !== document.getElementById('sad-cpass').value) return showToast('Passwords do not match', true);
    const obj = { emerg: document.querySelector('input[name="sad-emerg"]:checked')?.value || 'No' };
    sadIds.forEach(k => obj[k] = document.getElementById('sad-' + k)?.value.trim() || '');
    const idx = parseInt(document.getElementById('sad-edit-idx').value, 10);
    if (idx >= 0) saDoctors[idx] = obj; else saDoctors.push(obj);
    localStorage.setItem('arvion_doctors', JSON.stringify(saDoctors));
    resetSaDocForm();
    renderSaDoctors();
    if (typeof showToast === 'function') showToast('Clinician saved & synced to OPD');
  };

  window.editSaDoctor = function(i) {
    const d = saDoctors[i];
    if (!d) return;
    document.getElementById('sad-edit-idx').value = i;
    document.getElementById('sad-form-title').textContent = 'Edit Clinician: ' + d.dname;
    sadIds.forEach(k => { const el = document.getElementById('sad-' + k); if (el) el.value = d[k] || ''; });
    document.querySelectorAll('input[name="sad-emerg"]').forEach(r => r.checked = (r.value === d.emerg));
    document.getElementById('sa-doc-form').scrollIntoView({ behavior: 'smooth' });
  };

  window.resetSaDocForm = function() {
    document.getElementById('sa-doc-form').reset();
    document.getElementById('sad-edit-idx').value = '-1';
    document.getElementById('sad-form-title').textContent = 'Onboard New Clinician';
  };

  renderSaDoctors();
  // Auto-populate Full Specialty List, Practice Types & All Indian States/UTs
  (function initSaDocSelects() {
    const fill = (id, ph, arr) => { const el = document.getElementById(id); if (el) el.innerHTML = `<option value="">${ph}</option>` + arr.map(v => `<option>${v}</option>`).join(''); };
    fill('sad-spec', 'Select Specialty', [
      'Addiction psychiatrist','Adolescent medicine specialist','Allergist (immunologist)','Anesthesiologist','Ayurveda',
      'Cardiac electrophysiologist','Cardiologist','Cardiovascular surgeon','Clinical Psychologist','Colon and rectal surgeon',
      'Critical care medicine specialist','Dentist (Dental Surgeon)','Dermatologist','Developmental pediatrician','Dietitian',
      'Emergency medicine specialist','Endocrinologist','Family medicine physician','Forensic pathologist','Gastroenterologist',
      'Geriatric medicine specialist','Gynecologic oncologist','Gynecologist','Hand surgeon','Hematologist','Hepatologist',
      'Homeopath','Hospice and palliative medicine specialist','Hospitalist','Hyperbaric physician','Infectious disease specialist',
      'Internist','Interventional cardiologist','Medical examiner','Medical geneticist','Medicine','Naturopathy','Neonatologist',
      'Nephrologist','Neurological surgeon','Neurologist','Neurotherapy','Nuclear medicine specialist','Obstetrician',
      'Occupational medicine specialist','Oncologist','Ophthalmologist','Oral surgeon (maxillofacial surgeon)','Orthopedic',
      'Orthopedic surgeon','Otolaryngologist (ear, nose, and throat specialist)','Otolaryngologist (ENT specialist)',
      'Pain management specialist','Pathologist','Pediatrician','Perinatologist','Physiatrist','Plastic surgeon','Psychiatrist',
      'Psycho-Acupuncture','Pulmonologist','Radiation oncologist','Radiologist','Reproductive endocrinologist','Rheumatologist',
      'Sleep disorders specialist','Spinal cord injury specialist','Sports medicine specialist','Surgeon','Thoracic surgeon',
      'Urologist','Vascular surgeon'
    ]);
    const pt = document.getElementById('sad-ptype');
    if (pt) pt.innerHTML = ['Doctor (Clinician)','Medical Student','Doctor (Non Clinician)'].map(v => `<option>${v}</option>`).join('');
    fill('sad-state', 'Select State', [
      'Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh',
      'Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir',
      'Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram',
      'Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
      'Uttarakhand','West Bengal'
    ]);
  })();
  let wbFloors = JSON.parse(localStorage.getItem('arvion_floors') || '[]');
  let wbGroups = JSON.parse(localStorage.getItem('arvion_wards') || '[]');
  let wbTypes  = JSON.parse(localStorage.getItem('arvion_bed_types') || '[]');
  let wbBeds   = JSON.parse(localStorage.getItem('arvion_beds') || '[]');

  window.openWbView = function(v, btn) {
    document.querySelectorAll('.wb-view').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.wb-pill').forEach(b => b.classList.remove('active'));
    document.getElementById('wb-view-' + v).style.display = 'block';
    if (btn) btn.classList.add('active');
    renderWbAll();
  };

  window.renderWbAll = function() {
    const q = (document.getElementById('wb-search')?.value || '').toLowerCase();
    const syncWb = () => {
      localStorage.setItem('arvion_floors', JSON.stringify(wbFloors));
      localStorage.setItem('arvion_wards', JSON.stringify(wbGroups));
      localStorage.setItem('arvion_bed_types', JSON.stringify(wbTypes));
      localStorage.setItem('arvion_beds', JSON.stringify(wbBeds));
    };
    syncWb();
    const fillSel = (id, arr, key) => { const el = document.getElementById(id); if (el) el.innerHTML = '<option value="">Select</option>' + arr.map(x => `<option>${key ? x[key] : x}</option>`).join(''); };
    fillSel('wbg-floor', wbFloors, 'name');
    fillSel('wbb-type', wbTypes, '');
    fillSel('wbb-group', wbGroups, 'name');

    const filt = wbBeds.filter(b => [b.name, b.type, b.group, b.floor, b.status].join(' ').toLowerCase().includes(q));
    document.getElementById('wb-stat-total').textContent = 'Total: ' + wbBeds.length;
    document.getElementById('wb-stat-avail').textContent = 'Available: ' + wbBeds.filter(b => b.status === 'Available').length;
    document.getElementById('wb-stat-allot').textContent = 'Allotted: ' + wbBeds.filter(b => b.status !== 'Available').length;

    const actBtn = (fnEdit, fnDel, i) => `<button type="button" onclick="${fnEdit}(${i})" style="border:1px solid #134e4a;background:#f8f7f3;color:#134e4a;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Edit</button><button type="button" onclick="${fnDel}(${i})" style="border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;">Del</button>`;

    document.getElementById('wb-status-tbody').innerHTML = filt.length ? filt.map(b => {
      const idx = wbBeds.indexOf(b), ok = b.status === 'Available';
      return `<tr style="background:${ok?'#f0fdf4':'#fef2f2'};border-bottom:1px solid #e2e0d8;">
        <td style="padding:7px 10px;font-weight:700;color:#134e4a;">${b.name}</td><td style="padding:7px 10px;">${b.type}</td><td style="padding:7px 10px;">${b.group}</td><td style="padding:7px 10px;">${b.floor||'-'}</td>
        <td style="padding:7px 10px;"><button type="button" onclick="toggleWbStatus(${idx})" style="background:${ok?'#166534':'#b91c1c'};color:#fff;border:none;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;cursor:pointer;">${b.status}</button></td></tr>`;
    }).join('') : '<tr><td colspan="5" style="padding:12px;text-align:center;color:#64748b;">No beds added yet. Add Floors, Wards, Bed Types & Beds in the tabs above.</td></tr>';

    document.getElementById('wb-beds-tbody').innerHTML = filt.length ? filt.map(b => {
      const i = wbBeds.indexOf(b);
      return `<tr style="border-bottom:1px solid #e2e0d8;"><td style="padding:7px 10px;font-weight:700;">${b.name}</td><td style="padding:7px 10px;">${b.type}</td><td style="padding:7px 10px;">${b.group}</td><td style="padding:7px 10px;">${b.floor||'-'}</td><td style="padding:7px 10px;">${actBtn('editWbBed','delWbBed',i)}</td></tr>`;
    }).join('') : '<tr><td colspan="5" style="padding:12px;text-align:center;color:#64748b;">No beds found.</td></tr>';

    document.getElementById('wb-groups-tbody').innerHTML = wbGroups.length ? wbGroups.map((g, i) => `<tr style="border-bottom:1px solid #e2e0d8;"><td style="padding:6px 9px;font-weight:600;">${g.name}</td><td style="padding:6px 9px;">${g.floor}</td><td style="padding:6px 9px;">${g.desc||'-'}</td><td style="padding:6px 9px;">${actBtn('editWbGroup','delWbGroup',i)}</td></tr>`).join('') : '<tr><td colspan="4" style="padding:10px;text-align:center;color:#64748b;">No wards yet.</td></tr>';
    document.getElementById('wb-types-tbody').innerHTML = wbTypes.length ? wbTypes.map((t, i) => `<tr style="border-bottom:1px solid #e2e0d8;"><td style="padding:6px 9px;font-weight:600;">${t}</td><td style="padding:6px 9px;">${actBtn('editWbType','delWbType',i)}</td></tr>`).join('') : '<tr><td colspan="2" style="padding:10px;text-align:center;color:#64748b;">No bed types yet.</td></tr>';
    document.getElementById('wb-floors-tbody').innerHTML = wbFloors.length ? wbFloors.map((f, i) => `<tr style="border-bottom:1px solid #e2e0d8;"><td style="padding:7px 10px;font-weight:600;">${f.name}</td><td style="padding:7px 10px;">${f.desc||'-'}</td><td style="padding:7px 10px;">${actBtn('editWbFloor','delWbFloor',i)}</td></tr>`).join('') : '<tr><td colspan="3" style="padding:10px;text-align:center;color:#64748b;">No floors added yet.</td></tr>';
  };

  window.toggleWbStatus = i => { wbBeds[i].status = wbBeds[i].status === 'Available' ? 'Allotted' : 'Available'; renderWbAll(); };
  window.saveWbFloor = e => { e.preventDefault(); const i = +document.getElementById('wbf-idx').value, o = { name: document.getElementById('wbf-name').value.trim(), desc: document.getElementById('wbf-desc').value.trim() }; i >= 0 ? wbFloors[i] = o : wbFloors.push(o); e.target.reset(); document.getElementById('wbf-idx').value = -1; renderWbAll(); };
  window.editWbFloor = i => { document.getElementById('wbf-idx').value = i; document.getElementById('wbf-name').value = wbFloors[i].name; document.getElementById('wbf-desc').value = wbFloors[i].desc; };
  window.delWbFloor = i => { wbFloors.splice(i, 1); renderWbAll(); };

  window.saveWbType = e => { e.preventDefault(); const i = +document.getElementById('wbt-idx').value, v = document.getElementById('wbt-name').value.trim(); i >= 0 ? wbTypes[i] = v : wbTypes.push(v); e.target.reset(); document.getElementById('wbt-idx').value = -1; renderWbAll(); };
  window.editWbType = i => { document.getElementById('wbt-idx').value = i; document.getElementById('wbt-name').value = wbTypes[i]; };
  window.delWbType = i => { wbTypes.splice(i, 1); renderWbAll(); };

  window.saveWbGroup = e => { e.preventDefault(); const i = +document.getElementById('wbg-idx').value, o = { name: document.getElementById('wbg-name').value.trim(), floor: document.getElementById('wbg-floor').value, desc: document.getElementById('wbg-desc').value.trim() }; i >= 0 ? wbGroups[i] = o : wbGroups.push(o); e.target.reset(); document.getElementById('wbg-idx').value = -1; renderWbAll(); };
  window.editWbGroup = i => { document.getElementById('wbg-idx').value = i; document.getElementById('wbg-name').value = wbGroups[i].name; document.getElementById('wbg-floor').value = wbGroups[i].floor; document.getElementById('wbg-desc').value = wbGroups[i].desc; };
  window.delWbGroup = i => { wbGroups.splice(i, 1); renderWbAll(); };

  window.saveWbBed = e => { e.preventDefault(); const i = +document.getElementById('wbb-idx').value, grp = document.getElementById('wbb-group').value, flr = (wbGroups.find(g => g.name === grp) || {}).floor || ''; const o = { name: document.getElementById('wbb-name').value.trim(), type: document.getElementById('wbb-type').value, group: grp, floor: flr, status: document.getElementById('wbb-status').value }; i >= 0 ? wbBeds[i] = o : wbBeds.push(o); resetWbBed(); renderWbAll(); };
  window.editWbBed = i => { document.getElementById('wbb-idx').value = i; document.getElementById('wbb-name').value = wbBeds[i].name; document.getElementById('wbb-type').value = wbBeds[i].type; document.getElementById('wbb-group').value = wbBeds[i].group; document.getElementById('wbb-status').value = wbBeds[i].status; };
  window.delWbBed = i => { wbBeds.splice(i, 1); renderWbAll(); };
  window.resetWbBed = () => { document.getElementById('wbb-idx').value = -1; document.getElementById('wbb-name').value = ''; };
  window.importWbBeds = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { r.result.split(/\r?\n/).slice(1).forEach(l => { const [name, type, group] = l.split(',').map(s => s?.trim()); if (name) wbBeds.push({ name, type: type || 'General', group: group || 'General', floor: (wbGroups.find(g => g.name === group) || {}).floor || '', status: 'Available' }); }); renderWbAll(); }; r.readAsText(f); };

  renderWbAll();
  let saDepts = JSON.parse(localStorage.getItem('arvion_departments') || '[]');

  window.renderSaDepts = function() {
    localStorage.setItem('arvion_departments', JSON.stringify(saDepts));
    const branches = JSON.parse(localStorage.getItem('arvion_branches') || '[]');
    const docs = JSON.parse(localStorage.getItem('arvion_doctors') || '[]');

    const bFilter = document.getElementById('sadp-branch-filter');
    const bForm = document.getElementById('sadp-branch');
    const curFilter = bFilter ? bFilter.value : '';
    const bOpts = branches.map(b => `<option value="${b.name}">${b.name}</option>`).join('');
    if (bFilter) { bFilter.innerHTML = '<option value="">All Branches</option>' + bOpts; bFilter.value = curFilter; }
    if (bForm) { const curVal = bForm.value; bForm.innerHTML = '<option value="">Main / All Branches</option>' + bOpts; bForm.value = curVal; }

    const dl = document.getElementById('sadp-doc-list');
    if (dl) dl.innerHTML = docs.map(d => `<option value="${d.dname}">`).join('');

    const q = (document.getElementById('sadp-search')?.value || '').toLowerCase();
    const list = saDepts.filter(d => (!curFilter || d.branch === curFilter) && [d.name, d.branch, d.desc, d.hod, d.mobile].join(' ').toLowerCase().includes(q));
    const tb = document.getElementById('sadp-tbody');
    if (!tb) return;

    tb.innerHTML = list.length ? list.map(d => {
      const i = saDepts.indexOf(d);
      const docCount = docs.filter(doc => [doc.spec, doc.expertise, doc.keywords].join(' ').toLowerCase().includes(d.name.toLowerCase())).length;
      return `<tr style="border-bottom:1px solid #e2e0d8;">
        <td style="padding:8px 10px;font-weight:700;color:#134e4a;">${d.name}</td>
        <td style="padding:8px 10px;">${d.branch || 'Main / All'}</td>
        <td style="padding:8px 10px;">${d.desc || '-'}</td>
        <td style="padding:8px 10px;">${d.hod || '-'}</td>
        <td style="padding:8px 10px;">${d.mobile}</td>
        <td style="padding:8px 10px;"><span style="background:#134e4a;color:#fff;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700;">${docCount}</span></td>
        <td style="padding:8px 10px;"><button type="button" onclick="toggleSaDeptStatus(${i})" style="background:${d.active?'#166534':'#94a3b8'};color:#fff;border:none;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;cursor:pointer;">${d.active?'Active':'Inactive'}</button></td>
        <td style="padding:8px 10px;">
          <button type="button" onclick="editSaDept(${i})" style="border:1px solid #134e4a;background:#f8f7f3;color:#134e4a;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Edit</button>
          <button type="button" onclick="delSaDept(${i})" style="border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;">Del</button>
        </td>
      </tr>`;
    }).join('') : '<tr><td colspan="8" style="padding:14px;text-align:center;color:#64748b;">No clinical departments added yet. Add one below.</td></tr>';
  };

  window.saveSaDept = function(e) {
    e.preventDefault();
    const i = +document.getElementById('sadp-idx').value;
    const obj = {
      branch: document.getElementById('sadp-branch').value,
      name: document.getElementById('sadp-name').value.trim(),
      hod: document.getElementById('sadp-hod').value.trim(),
      mobile: document.getElementById('sadp-mobile').value.trim(),
      desc: document.getElementById('sadp-desc').value.trim(),
      active: i >= 0 ? saDepts[i].active : true
    };
    i >= 0 ? saDepts[i] = obj : saDepts.push(obj);
    resetSaDept();
    renderSaDepts();
  };

  window.editSaDept = function(i) {
    const d = saDepts[i]; if (!d) return;
    document.getElementById('sadp-idx').value = i;
    document.getElementById('sadp-form-title').textContent = 'Edit Department: ' + d.name;
    document.getElementById('sadp-branch').value = d.branch || '';
    document.getElementById('sadp-name').value = d.name;
    document.getElementById('sadp-hod').value = d.hod || '';
    document.getElementById('sadp-mobile').value = d.mobile;
    document.getElementById('sadp-desc').value = d.desc || '';
  };

  window.delSaDept = i => { saDepts.splice(i, 1); renderSaDepts(); };
  window.toggleSaDeptStatus = i => { saDepts[i].active = !saDepts[i].active; renderSaDepts(); };
  window.resetSaDept = () => { document.getElementById('sadp-form').reset(); document.getElementById('sadp-idx').value = -1; document.getElementById('sadp-form-title').textContent = 'Add / Edit Clinical Department'; };

  renderSaDepts();
  let saBranches = JSON.parse(localStorage.getItem('arvion_branches') || '[]');
  const sabIds = ['name','cperson','email','mobile','phone','addr','locality','city','state','zip','gst','cin','services','notes','open','close','paper','orient','copies','opd-test','opd-proc','opd-cons','opd-med','opd-oth','ipd-proc','ipd-inv','ipd-sup','ipd-ot','ipd-med','ipd-lab','ipd-bed','ipd-vis','ipd-oth','logo-data','bg-data','img-data','thumb-data'];

  (function initSaBranchOpts() {
    const st = document.getElementById('sab-state'), src = document.getElementById('sad-state');
    if (st && src) st.innerHTML = src.innerHTML;
    const wb = document.getElementById('sab-weekoff-box');
    if (wb) wb.innerHTML = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d => `<label style="flex-direction:row;align-items:center;gap:4px;"><input type="checkbox" name="sab-off" value="${d}"> ${d}</label>`).join('');
  })();

  window.readSabImg = (e, targetId) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => document.getElementById(targetId).value = r.result; r.readAsDataURL(f); };

  window.renderSaBranches = function() {
    localStorage.setItem('arvion_branches', JSON.stringify(saBranches));
    document.getElementById('sab-count').textContent = saBranches.length + ' Branch' + (saBranches.length === 1 ? '' : 'es');
    const tb = document.getElementById('sab-tbody');
    if (tb) tb.innerHTML = saBranches.length ? saBranches.map((b, i) => `
      <tr style="border-bottom:1px solid #e2e0d8;">
        <td style="padding:8px 10px;font-weight:700;color:#134e4a;">${b.name}<div style="font-size:11px;color:#64748b;font-weight:400;">${b.email}</div></td>
        <td style="padding:8px 10px;">${b.city}, ${b.state} - ${b.zip}</td>
        <td style="padding:8px 10px;">${b.cperson}<div style="font-size:11px;color:#64748b;">${b.mobile}</div></td>
        <td style="padding:8px 10px;">${b.gst || '-'}<div style="font-size:11px;color:#64748b;">${b.cin || ''}</div></td>
        <td style="padding:8px 10px;">${b.open} – ${b.close}<div style="font-size:11px;color:#b91c1c;">${(b.weekOff||[]).join(', ')||'Open All Days'}</div></td>
        <td style="padding:8px 10px;">
          <button type="button" onclick="editSaBranch(${i})" style="border:1px solid #134e4a;background:#f8f7f3;color:#134e4a;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Edit</button>
          <button type="button" onclick="delSaBranch(${i})" style="border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;padding:3px 8px;border-radius:4px;font-size:11px;cursor:pointer;">Del</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="6" style="padding:14px;text-align:center;color:#64748b;">No branches registered yet. Add one below.</td></tr>';
    if (typeof renderSaDepts === 'function') renderSaDepts();
    if (typeof renderAllBranches === 'function') renderAllBranches();
  };

  window.saveSaBranch = function(e) {
    e.preventDefault();
    const obj = {
      showGst: document.getElementById('sab-show-gst').checked,
      showRef: document.getElementById('sab-show-ref').checked,
      weekOff: [...document.querySelectorAll('input[name="sab-off"]:checked')].map(c => c.value),
      rxMode: document.querySelector('input[name="sab-rxmode"]:checked')?.value || 'None'
    };
    sabIds.forEach(k => obj[k] = document.getElementById('sab-' + k)?.value.trim() || '');
    const i = +document.getElementById('sab-idx').value;
    i >= 0 ? saBranches[i] = obj : saBranches.push(obj);
    resetSaBranch();
    renderSaBranches();
    if (typeof showToast === 'function') showToast('Branch saved & synced');
  };

  window.editSaBranch = function(i) {
    const b = saBranches[i]; if (!b) return;
    document.getElementById('sab-idx').value = i;
    document.getElementById('sab-form-title').textContent = 'Edit Branch: ' + b.name;
    sabIds.forEach(k => { const el = document.getElementById('sab-' + k); if (el) el.value = b[k] || ''; });
    document.getElementById('sab-show-gst').checked = !!b.showGst;
    document.getElementById('sab-show-ref').checked = !!b.showRef;
    document.querySelectorAll('input[name="sab-off"]').forEach(c => c.checked = (b.weekOff || []).includes(c.value));
    document.querySelectorAll('input[name="sab-rxmode"]').forEach(r => r.checked = (r.value === b.rxMode));
    document.getElementById('sab-form').scrollIntoView({ behavior: 'smooth' });
  };

  window.delSaBranch = i => { saBranches.splice(i, 1); renderSaBranches(); };
  window.resetSaBranch = () => { document.getElementById('sab-form').reset(); document.getElementById('sab-idx').value = -1; document.getElementById('sab-form-title').textContent = 'Register / Edit Hospital Branch'; };

  renderSaBranches();
  window.renderAllBranches = function() {
    const list = JSON.parse(localStorage.getItem('arvion_branches') || '[]');
    const cSel = document.getElementById('ab-city-filter');
    const curCity = cSel ? cSel.value : '';
    if (cSel) {
      const cities = [...new Set(list.map(b => b.city).filter(Boolean))];
      cSel.innerHTML = '<option value="">All Cities</option>' + cities.map(c => `<option>${c}</option>`).join('');
      cSel.value = curCity;
    }
    const q = (document.getElementById('ab-search')?.value || '').toLowerCase();
    const filt = list.filter(b => (!curCity || b.city === curCity) && [b.name, b.cperson, b.email, b.addr, b.locality, b.city].join(' ').toLowerCase().includes(q));
    const tb = document.getElementById('ab-tbody');
    if (!tb) return;

    const btn = (lbl, title, fn) => `<button type="button" title="${title}" onclick="${fn}" style="border:1px solid #cbd5e1;background:#f8f7f3;color:#134e4a;padding:2px 6px;border-radius:4px;font-size:11px;cursor:pointer;margin-right:3px;">${lbl}</button>`;

    tb.innerHTML = filt.length ? filt.map(b => {
      const i = list.indexOf(b);
      return `<tr style="border-bottom:1px solid #e2e0d8;">
        <td style="padding:8px 10px;font-weight:700;color:#134e4a;">${b.name}</td>
        <td style="padding:8px 10px;">${b.cperson}<div style="font-size:11px;color:#64748b;">${b.mobile}</div></td>
        <td style="padding:8px 10px;">${b.email}</td>
        <td style="padding:8px 10px;">${b.addr}<div style="font-size:11px;color:#64748b;">${b.locality}, ${b.state}</div></td>
        <td style="padding:8px 10px;">${b.city}</td>
        <td style="padding:8px 10px;">${b.open} – ${b.close}</td>
        <td style="padding:8px 10px;">${(b.weekOff && b.weekOff.length) ? b.weekOff.join(', ') : 'No weekly off'}</td>
        <td style="padding:8px 10px;white-space:nowrap;">
          ${btn('<i class="fa-solid fa-pen"></i>', 'Edit Branch', `openSaOpsTab('add-branch',document.querySelectorAll('.sa-ops-tab')[3]);editSaBranch(${i});`)}
          ${btn('<i class="fa-solid fa-user-plus"></i>', 'Assign Staff / Access', `openAbDrawer(${i},'staff')`)}
          ${btn('<i class="fa-solid fa-indian-rupee-sign"></i>', 'Branch Charges', `openSaOpsTab('charges',document.querySelectorAll('.sa-ops-tab')[5])`)}
          ${btn('<i class="fa-solid fa-eye"></i>', 'View Details', `openAbDrawer(${i},'view')`)}
          ${btn('<i class="fa-solid fa-users"></i>', 'Branch Team', `openAbDrawer(${i},'team')`)}
        </td>
      </tr>`;
    }).join('') : '<tr><td colspan="8" style="padding:14px;text-align:center;color:#64748b;">No matching hospital branches found.</td></tr>';
  };

  window.openAbDrawer = function(i, mode) {
    const b = saBranches[i]; if (!b) return;
    const dr = document.getElementById('ab-drawer'), title = document.getElementById('ab-drawer-title'), body = document.getElementById('ab-drawer-body');
    dr.style.display = 'block';
    b.staff = b.staff || [];
    if (mode === 'view') {
      title.textContent = 'Branch Overview: ' + b.name;
      body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <div><b>GSTIN:</b> ${b.gst||'-'} | <b>CIN:</b> ${b.cin||'-'}</div>
        <div><b>Services:</b> ${b.services||'-'}</div>
        <div><b>Print Setup:</b> ${b.paper} (${b.orient}, ${b.copies} copy) | Rx: ${b.rxMode}</div>
      </div>`;
    } else if (mode === 'staff' || mode === 'team') {
      title.textContent = 'Branch Staff & Access Control: ' + b.name;
      body.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:8px;">
        <input id="ab-st-name" placeholder="Staff / Admin Name" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px;">
        <input id="ab-st-email" placeholder="Login Email" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px;">
        <select id="ab-st-role" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px;"><option>Branch Admin</option><option>Reception</option><option>Lab</option><option>Pharmacy</option></select>
        <button type="button" onclick="addAbStaff(${i})" style="background:#134e4a;color:#fff;border:none;padding:5px 12px;border-radius:5px;font-size:12px;font-weight:700;cursor:pointer;">+ Grant Access</button>
      </div>
      <div>${b.staff.length ? b.staff.map((s, si) => `<span style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #cbd5e1;padding:3px 9px;border-radius:12px;margin:2px;font-size:11.5px;"><b>${s.name}</b> (${s.role} • ${s.email}) <a href="#" onclick="remAbStaff(${i},${si});return false;" style="color:#b91c1c;text-decoration:none;font-weight:700;">×</a></span>`).join('') : '<span style="color:#64748b;">No staff assigned to this branch yet.</span>'}</div>`;
    }
  };

  window.addAbStaff = i => {
    const name = document.getElementById('ab-st-name').value.trim(), email = document.getElementById('ab-st-email').value.trim(), role = document.getElementById('ab-st-role').value;
    if (!name || !email) return;
    saBranches[i].staff = saBranches[i].staff || [];
    saBranches[i].staff.push({ name, email, role });
    renderSaBranches(); openAbDrawer(i, 'staff');
  };
  window.remAbStaff = (i, si) => { saBranches[i].staff.splice(si, 1); renderSaBranches(); openAbDrawer(i, 'staff'); };

  renderAllBranches();
  const chgTypes = ['Investigations','Procedures','Pathlab','Medicine','Consultation','Bed','Operation Theatre','Supplier','Others'];
  let saChargeCats = JSON.parse(localStorage.getItem('arvion_charge_cats') || '[]');
  let saCharges = JSON.parse(localStorage.getItem('arvion_charges') || '[]');

  ['chgr-type','chgc-type'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = '<option value="">Select Charge Type</option>' + chgTypes.map(t => `<option>${t}</option>`).join(''); });

  window.openChgView = function(v, btn) {
    document.querySelectorAll('.chg-view').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.chg-pill').forEach(b => b.classList.remove('active'));
    document.getElementById('chg-view-' + v).style.display = 'block';
    if (btn) btn.classList.add('active');
    renderChgAll();
  };

  window.syncChgCatOpts = function() {
    const t = document.getElementById('chgr-type')?.value || '';
    const sel = document.getElementById('chgr-cat');
    if (!sel) return;
    const filtered = saChargeCats.filter(c => c.active !== false && (!t || c.type === t));
    sel.innerHTML = '<option value="">Select Category</option>' + (filtered.length ? filtered : saChargeCats).map(c => `<option value="${c.name}">${c.name}</option>`).join('');
  };

  window.renderChgAll = function() {
    localStorage.setItem('arvion_charge_cats', JSON.stringify(saChargeCats));
    localStorage.setItem('arvion_charges', JSON.stringify(saCharges));
    syncChgCatOpts();
    const q = (document.getElementById('chg-search')?.value || '').toLowerCase();
    const act = (fnE, fnD, i) => `<button type="button" onclick="${fnE}(${i})" style="border:1px solid #134e4a;background:#f8f7f3;color:#134e4a;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Edit</button><button type="button" onclick="${fnD}(${i})" style="border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;">Del</button>`;

    const fRates = saCharges.filter(r => [r.type, r.cat, r.name, r.code, r.desc].join(' ').toLowerCase().includes(q));
    document.getElementById('chg-rates-tbody').innerHTML = fRates.length ? fRates.map(r => {
      const i = saCharges.indexOf(r);
      return `<tr style="border-bottom:1px solid #e2e0d8;"><td style="padding:7px 10px;">${r.type}</td><td style="padding:7px 10px;">${r.cat}</td><td style="padding:7px 10px;font-weight:700;color:#134e4a;">${r.name}</td><td style="padding:7px 10px;">${r.code}</td><td style="padding:7px 10px;">${r.desc||'-'}</td><td style="padding:7px 10px;font-weight:700;">₹${Number(r.amt||0).toFixed(2)}</td><td style="padding:7px 10px;">${act('editChgRate','delChgRate',i)}</td></tr>`;
    }).join('') : '<tr><td colspan="7" style="padding:12px;text-align:center;color:#64748b;">No hospital charges added yet. Add categories first, then add charges below.</td></tr>';

    const fCats = saChargeCats.filter(c => [c.name, c.desc, c.type].join(' ').toLowerCase().includes(q));
    document.getElementById('chg-cats-tbody').innerHTML = fCats.length ? fCats.map(c => {
      const i = saChargeCats.indexOf(c);
      return `<tr style="border-bottom:1px solid #e2e0d8;"><td style="padding:7px 10px;font-weight:700;color:#134e4a;">${c.name}</td><td style="padding:7px 10px;">${c.desc||'-'}</td><td style="padding:7px 10px;">${c.type}</td><td style="padding:7px 10px;"><button type="button" onclick="toggleChgCat(${i})" style="background:${c.active!==false?'#166534':'#94a3b8'};color:#fff;border:none;padding:2px 9px;border-radius:10px;font-size:11px;cursor:pointer;">${c.active!==false?'Active':'Inactive'}</button></td><td style="padding:7px 10px;">${act('editChgCat','delChgCat',i)}</td></tr>`;
    }).join('') : '<tr><td colspan="5" style="padding:12px;text-align:center;color:#64748b;">No billing categories added yet.</td></tr>';
  };

  window.saveChgCat = e => { e.preventDefault(); const i = +document.getElementById('chgc-idx').value, o = { name: document.getElementById('chgc-name').value.trim(), type: document.getElementById('chgc-type').value, desc: document.getElementById('chgc-desc').value.trim(), active: i >= 0 ? saChargeCats[i].active : true }; i >= 0 ? saChargeCats[i] = o : saChargeCats.push(o); resetChgCat(); renderChgAll(); };
  window.editChgCat = i => { const c = saChargeCats[i]; document.getElementById('chgc-idx').value = i; document.getElementById('chgc-name').value = c.name; document.getElementById('chgc-type').value = c.type; document.getElementById('chgc-desc').value = c.desc || ''; };
  window.delChgCat = i => { saChargeCats.splice(i, 1); renderChgAll(); };
  window.toggleChgCat = i => { saChargeCats[i].active = saChargeCats[i].active === false; renderChgAll(); };
  window.resetChgCat = () => { document.getElementById('chgc-idx').value = -1; document.getElementById('chgc-name').value = ''; document.getElementById('chgc-desc').value = ''; };

  window.saveChgRate = e => { e.preventDefault(); const i = +document.getElementById('chgr-idx').value, o = { type: document.getElementById('chgr-type').value, cat: document.getElementById('chgr-cat').value, name: document.getElementById('chgr-name').value.trim(), code: document.getElementById('chgr-code').value.trim(), amt: document.getElementById('chgr-amt').value, desc: document.getElementById('chgr-desc').value.trim() }; i >= 0 ? saCharges[i] = o : saCharges.push(o); resetChgRate(); renderChgAll(); };
  window.editChgRate = i => { const r = saCharges[i]; document.getElementById('chgr-idx').value = i; document.getElementById('chgr-type').value = r.type; syncChgCatOpts(); document.getElementById('chgr-cat').value = r.cat; document.getElementById('chgr-name').value = r.name; document.getElementById('chgr-code').value = r.code; document.getElementById('chgr-amt').value = r.amt; document.getElementById('chgr-desc').value = r.desc || ''; };
  window.delChgRate = i => { saCharges.splice(i, 1); renderChgAll(); };
  window.resetChgRate = () => { document.getElementById('chgr-idx').value = -1; ['chgr-name','chgr-code','chgr-amt','chgr-desc'].forEach(id => document.getElementById(id).value = ''); };

  window.importChgRates = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { r.result.split(/\r?\n/).slice(1).forEach(l => { const [type, cat, name, code, amt, desc] = l.split(',').map(s => s?.trim()); if (name) saCharges.push({ type: type || 'Others', cat: cat || 'General', name, code: code || '-', amt: amt || 0, desc: desc || '' }); }); renderChgAll(); }; r.readAsText(f); };
  window.importChgCats = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { r.result.split(/\r?\n/).slice(1).forEach(l => { const [name, desc, type] = l.split(',').map(s => s?.trim()); if (name) saChargeCats.push({ name, desc: desc || '', type: type || 'Others', active: true }); }); renderChgAll(); }; r.readAsText(f); };

  renderChgAll();
  let saIncomeHeads = JSON.parse(localStorage.getItem('arvion_income_heads') || '[]');

  window.renderIncHeads = function() {
    localStorage.setItem('arvion_income_heads', JSON.stringify(saIncomeHeads));
    const q = (document.getElementById('inc-search')?.value || '').toLowerCase();
    const list = saIncomeHeads.filter(x => [x.name, x.desc].join(' ').toLowerCase().includes(q));
    const tb = document.getElementById('inc-tbody');
    if (!tb) return;
    tb.innerHTML = list.length ? list.map(x => {
      const i = saIncomeHeads.indexOf(x), ok = x.active !== false;
      return `<tr style="border-bottom:1px solid #e2e0d8;">
        <td style="padding:8px 10px;font-weight:700;color:#134e4a;">${x.name}</td>
        <td style="padding:8px 10px;">${x.desc || '-'}</td>
        <td style="padding:8px 10px;"><button type="button" onclick="toggleIncHead(${i})" style="background:${ok?'#166534':'#94a3b8'};color:#fff;border:none;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;cursor:pointer;">${ok?'Active':'Inactive'}</button></td>
        <td style="padding:8px 10px;">
          <button type="button" onclick="editIncHead(${i})" style="border:1px solid #134e4a;background:#f8f7f3;color:#134e4a;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Edit</button>
          <button type="button" onclick="delIncHead(${i})" style="border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;">Del</button>
        </td>
      </tr>`;
    }).join('') : '<tr><td colspan="4" style="padding:14px;text-align:center;color:#64748b;">No income heads added yet. Add one below.</td></tr>';
  };

  window.saveIncHead = e => { e.preventDefault(); const i = +document.getElementById('inc-idx').value, o = { name: document.getElementById('inc-name').value.trim(), desc: document.getElementById('inc-desc').value.trim(), active: i >= 0 ? saIncomeHeads[i].active : true }; i >= 0 ? saIncomeHeads[i] = o : saIncomeHeads.push(o); resetIncHead(); renderIncHeads(); };
  window.editIncHead = i => { const x = saIncomeHeads[i]; document.getElementById('inc-idx').value = i; document.getElementById('inc-form-title').textContent = 'Edit Income Head: ' + x.name; document.getElementById('inc-name').value = x.name; document.getElementById('inc-desc').value = x.desc || ''; };
  window.delIncHead = i => { saIncomeHeads.splice(i, 1); renderIncHeads(); };
  window.toggleIncHead = i => { saIncomeHeads[i].active = saIncomeHeads[i].active === false; renderIncHeads(); };
  window.resetIncHead = () => { document.getElementById('inc-form').reset(); document.getElementById('inc-idx').value = -1; document.getElementById('inc-form-title').textContent = 'Add / Edit Income Head'; };

  renderIncHeads();
  let saExpenseHeads = JSON.parse(localStorage.getItem('arvion_expense_heads') || '[]');

  window.renderExpHeads = function() {
    localStorage.setItem('arvion_expense_heads', JSON.stringify(saExpenseHeads));
    const q = (document.getElementById('exp-search')?.value || '').toLowerCase();
    const list = saExpenseHeads.filter(x => [x.name, x.desc].join(' ').toLowerCase().includes(q));
    const tb = document.getElementById('exp-tbody');
    if (!tb) return;
    tb.innerHTML = list.length ? list.map(x => {
      const i = saExpenseHeads.indexOf(x), ok = x.active !== false;
      return `<tr style="border-bottom:1px solid #e2e0d8;">
        <td style="padding:8px 10px;font-weight:700;color:#134e4a;">${x.name}</td>
        <td style="padding:8px 10px;">${x.desc || '-'}</td>
        <td style="padding:8px 10px;"><button type="button" onclick="toggleExpHead(${i})" style="background:${ok?'#166534':'#94a3b8'};color:#fff;border:none;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;cursor:pointer;">${ok?'Active':'Inactive'}</button></td>
        <td style="padding:8px 10px;">
          <button type="button" onclick="editExpHead(${i})" style="border:1px solid #134e4a;background:#f8f7f3;color:#134e4a;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Edit</button>
          <button type="button" onclick="delExpHead(${i})" style="border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;">Del</button>
        </td>
      </tr>`;
    }).join('') : '<tr><td colspan="4" style="padding:14px;text-align:center;color:#64748b;">No expense heads added yet. Add one below.</td></tr>';
  };

  window.saveExpHead = e => { e.preventDefault(); const i = +document.getElementById('exp-idx').value, o = { name: document.getElementById('exp-name').value.trim(), desc: document.getElementById('exp-desc').value.trim(), active: i >= 0 ? saExpenseHeads[i].active : true }; i >= 0 ? saExpenseHeads[i] = o : saExpenseHeads.push(o); resetExpHead(); renderExpHeads(); };
  window.editExpHead = i => { const x = saExpenseHeads[i]; document.getElementById('exp-idx').value = i; document.getElementById('exp-form-title').textContent = 'Edit Expense Head: ' + x.name; document.getElementById('exp-name').value = x.name; document.getElementById('exp-desc').value = x.desc || ''; };
  window.delExpHead = i => { saExpenseHeads.splice(i, 1); renderExpHeads(); };
  window.toggleExpHead = i => { saExpenseHeads[i].active = saExpenseHeads[i].active === false; renderExpHeads(); };
  window.resetExpHead = () => { document.getElementById('exp-form').reset(); document.getElementById('exp-idx').value = -1; document.getElementById('exp-form-title').textContent = 'Add / Edit Expense Head'; };

  renderExpHeads();
  // Auto-Sync Super Admin Doctors (arvion_doctors) into Admin & Reception OPD
  window.syncSaDoctorsToOpd = function() {
    const docs = JSON.parse(localStorage.getItem('arvion_doctors') || '[]');
    const optHtml = '<option value="">Select Doctor</option>' + docs.map(d =>
      `<option value="${d.dname}" data-spec="${d.spec}" data-email="${d.email}">${d.dname} (${d.spec})</option>`
    ).join('');

    // 1. Sync all OPD doctor <select> dropdowns (Admin OPD, Reception OPD, Booking modals)
    document.querySelectorAll('#opd-doctor, #opd-doc-select, #adm-opd-doctor, select[name="doctor"], .opd-doctor-select').forEach(sel => {
      const cur = sel.value;
      sel.innerHTML = optHtml;
      if (cur) sel.value = cur;
    });

    // 2. Sync OPD visual doctor cards container if present in Admin / Reception OPD
    document.querySelectorAll('#opd-doctor-cards, #adm-opd-doctor-cards, .opd-doctor-grid').forEach(box => {
      box.innerHTML = docs.length ? docs.map(d => `
        <div onclick="document.querySelectorAll('#opd-doctor,#opd-doc-select,#adm-opd-doctor,.opd-doctor-select').forEach(s=>s.value='${d.dname.replace(/'/g,"\\'")}')"
             style="border:1px solid #cbd5e1;border-left:4px solid #134e4a;background:#f8f7f3;padding:8px 12px;border-radius:7px;cursor:pointer;">
          <div style="font-weight:700;color:#134e4a;font-size:13px;">${d.dname}</div>
          <div style="font-size:11.5px;color:#475569;">${d.spec} • ${d.ug}${d.pg ? ' / '+d.pg : ''}</div>
          <div style="font-size:11px;color:#0f766e;">${d.desig || d.ptype} (${d.exp} yrs)</div>
        </div>`).join('') : '<div style="color:#64748b;font-size:12px;">No doctors registered in Super Admin yet.</div>';
    });
  };

  // Trigger sync immediately on load, whenever a doctor is saved, and when switching to OPD tab
  const _origSaveSaDoctor = window.saveSaDoctor;
  window.saveSaDoctor = function(e) { _origSaveSaDoctor(e); syncSaDoctorsToOpd(); };
  document.addEventListener('click', e => { if (e.target.closest('[onclick*="opd"]')) setTimeout(syncSaDoctorsToOpd, 50); });
  syncSaDoctorsToOpd(); 
var ddDocIdx = 0, ddSlot = '10:00', ddFilter = 'All';
function toggleOpdDoctorDesk(show) {
  document.getElementById('opd-doctor-desk-view').style.display = show ? 'block' : 'none';
  var btn = document.getElementById('btn-opd-doc-desk');
  btn.style.background = show ? '#134e4a' : '#f8f7f3';
  btn.style.color = show ? '#fff' : '#134e4a';
  if (show) renderDoctorDesk();
}

function selectDdDoctor(i) {
  ddDocIdx = i;
  var d = JSON.parse(localStorage.getItem('arvion_doctors') || '[]')[i];
  if (d) document.querySelectorAll('select').forEach(function(s) {
    Array.from(s.options).forEach(function(o, k) { if (o.text.includes(d.dname)) s.selectedIndex = k; });
  });
  renderDoctorDesk();
}

function selectDdSlot(t) {
  ddSlot = t;
  document.getElementById('dd-time').value = t;
  renderDoctorDesk();
}

function setDdFilter(st, el) {
  ddFilter = st;
  document.querySelectorAll('#dd-status-tabs .dd-tab').forEach(function(b) {
    b.style.background = '#f8f7f3'; b.style.color = '#134e4a'; b.style.borderColor = '#cbd5e1';
  });
  if (el) { el.style.background = '#134e4a'; el.style.color = '#fff'; el.style.borderColor = '#134e4a'; }
  renderDoctorDesk();
}

function updateDdStatus(id, status) {
  var q = JSON.parse(localStorage.getItem('arvion_dd_queue') || '[]').map(function(p) {
    if (p.id === id) p.status = status;
    return p;
  });
  localStorage.setItem('arvion_dd_queue', JSON.stringify(q));
  renderDoctorDesk();
}

function saveDdPatient(e) {
  e.preventDefault();
  var d = JSON.parse(localStorage.getItem('arvion_doctors') || '[]')[ddDocIdx];
  if (!d) return;
  var q = JSON.parse(localStorage.getItem('arvion_dd_queue') || '[]');
  q.push({
    id: 'DD-' + Date.now(), docEmail: d.email, docName: d.dname, spec: d.spec,
    abhaAddr: document.getElementById('dd-abha-addr').value,
    abhaNum: document.getElementById('dd-abha-num').value,
    phone: document.getElementById('dd-phone').value,
    pname: document.getElementById('dd-pname').value,
    gender: document.getElementById('dd-gender').value,
    age: document.getElementById('dd-age').value,
    weight: document.getElementById('dd-weight').value,
    height: document.getElementById('dd-height').value,
    sdw: document.getElementById('dd-sdw').value,
    address: document.getElementById('dd-address').value,
    slot: document.getElementById('dd-time').value || ddSlot,
    status: 'Waiting',
    vtype: document.querySelector('input[name="dd_vtype"]:checked').value,
    mode: document.querySelector('input[name="dd_mode"]:checked').value
  });
  localStorage.setItem('arvion_dd_queue', JSON.stringify(q));
  e.target.reset();
  document.getElementById('dd-time').value = ddSlot;
  renderDoctorDesk();
}

function renderDoctorDesk() {
  var list = JSON.parse(localStorage.getItem('arvion_doctors') || '[]');
  if (ddDocIdx >= list.length) ddDocIdx = 0;
  var d = list[ddDocIdx];

  document.getElementById('dd-doctor-cards').innerHTML = list.length ? list.map(function(x, i) {
    var ini = (x.dname || 'DR').replace(/^Dr\.?\s*/i, '').slice(0, 2).toUpperCase();
    return '<div onclick="selectDdDoctor(' + i + ')" style="cursor:pointer;text-align:center;padding:8px;border-radius:8px;border:2px solid ' + (i === ddDocIdx ? '#134e4a' : '#e2e8f0') + ';background:' + (i === ddDocIdx ? '#f8f7f3' : '#fff') + ';">' +
      '<div style="width:40px;height:40px;margin:0 auto 4px;border-radius:50%;background:#134e4a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;">' + ini + '</div>' +
      '<div style="font-size:11.5px;font-weight:700;color:#134e4a;">' + x.dname + '</div>' +
      '<div style="font-size:10px;color:#475569;">' + x.spec + '</div></div>';
  }).join('') : '<div style="padding:10px;color:#64748b;font-size:12px;">No doctors registered yet.</div>';

  var docQ = JSON.parse(localStorage.getItem('arvion_dd_queue') || '[]').filter(function(p) { return d && p.docEmail === d.email; });
  document.getElementById('dd-slot-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  document.getElementById('dd-slot-doc-label').textContent = d ? (d.dname + ' • ' + d.spec) : 'Select a doctor';

  var times = [];
  for (var h = 9; h <= 19; h++) ['00', '15', '30', '45'].forEach(function(m) { times.push((h < 10 ? '0' : '') + h + ':' + m); });
  document.getElementById('dd-slot-list').innerHTML = times.map(function(t) {
    var b = docQ.filter(function(p) { return p.slot === t && p.status !== 'Cancelled'; });
    return '<div onclick="selectDdSlot(\'' + t + '\')" style="display:flex;justify-content:space-between;padding:4px 7px;margin-bottom:2px;border-radius:4px;font-size:11px;cursor:pointer;background:' + (ddSlot === t ? '#134e4a' : b.length ? '#ecfdf5' : '#f8f7f3') + ';color:' + (ddSlot === t ? '#fff' : '#1e293b') + ';">' +
      '<b>' + t + '</b><span>' + (b.length ? b.map(function(x) { return x.pname; }).join(', ') : 'Available') + '</span></div>';
  }).join('');

  document.getElementById('dd-count-walkin').textContent = docQ.filter(function(p) { return p.vtype === 'Walk-In'; }).length;
  document.getElementById('dd-count-appt').textContent = docQ.filter(function(p) { return p.vtype === 'Appointment'; }).length;
  document.getElementById('dd-f-all').textContent = docQ.length;
  document.getElementById('dd-f-wait').textContent = docQ.filter(function(p) { return p.status === 'Waiting'; }).length;
  document.getElementById('dd-f-rx').textContent = docQ.filter(function(p) { return p.status === 'Rx Ready'; }).length;
  document.getElementById('dd-f-canc').textContent = docQ.filter(function(p) { return p.status === 'Cancelled'; }).length;

  var rows = ddFilter === 'All' ? docQ : docQ.filter(function(p) { return p.status === ddFilter; });
  document.getElementById('dd-patient-tbody').innerHTML = rows.length ? rows.map(function(p, i) {
    return '<tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:6px;">' + (i + 1) + '</td>' +
      '<td style="padding:6px;"><b>' + p.pname + '</b><br><span style="font-size:10px;color:#64748b;">' + p.phone + ' • ' + p.mode + '</span></td>' +
      '<td style="padding:6px;">' + p.vtype + '</td><td style="padding:6px;">' + p.slot + '</td><td style="padding:6px;">' + p.status + '</td>' +
      '<td style="padding:6px;"><button type="button" onclick="updateDdStatus(\'' + p.id + '\',\'Rx Ready\')" style="background:#134e4a;color:#fff;border:none;padding:2px 6px;border-radius:4px;font-size:10px;cursor:pointer;">Rx</button> ' +
      '<button type="button" onclick="updateDdStatus(\'' + p.id + '\',\'Cancelled\')" style="background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;padding:2px 6px;border-radius:4px;font-size:10px;cursor:pointer;">Cancel</button></td></tr>';
  }).join('') : '<tr><td colspan="6" style="padding:12px;text-align:center;color:#64748b;">No patients queued yet.</td></tr>';
}
 // ==========================================
  // IPD DISCHARGE SUMMARY CONTROLLER
  // ==========================================
  const ipdDischargeTemplates = {
    hernia: {
      type: 'Normal',
      icd: 'K40.90',
      icdDesc: 'Unilateral inguinal hernia, without obstruction or gangrene',
      pastMedical: 'No history of Hypertension / Diabetes Mellitus.',
      surgicalHistory: 'Lichtenstein Mesh Repair performed.',
      rx: 'Tab Cefuroxime 500mg 1-0-1 x 5 days\nTab Zerodol-SP 1-0-1 after food x 3 days\nTab Pantocid 40mg 1-0-0 empty stomach x 5 days',
      course: 'Patient admitted with right groin swelling. Underwent mesh repair under spinal anaesthesia. Mobilized on Day 1. Vitals stable. Tolerating normal diet.',
      comments: 'Review in OPD after 7 days for suture check. Avoid heavy lifting for 6 weeks.'
    },
    chole: {
      type: 'Normal',
      icd: 'K80.20',
      icdDesc: 'Calculus of gallbladder without cholecystitis without obstruction',
      pastMedical: 'Known hypertensive on regular medication.',
      surgicalHistory: 'Laparoscopic Cholecystectomy performed.',
      rx: 'Tab Augmentin 625mg 1-0-1 x 5 days\nTab Ultracet 1-0-1 x 3 days SOS\nCap Pan-D 1-0-0 empty stomach x 7 days',
      course: 'Underwent elective laparoscopic cholecystectomy. Drain removed on post-op day 1. Wound healthy. Discharged in stable condition.',
      comments: 'Low fat diet advised. Follow up in Surgical OPD after 5 days.'
    },
    appendicitis: {
      type: 'Normal',
      icd: 'K35.80',
      icdDesc: 'Acute appendicitis, uncomplicated',
      pastMedical: 'Nil significant.',
      surgicalHistory: 'Appendectomy performed.',
      rx: 'Tab Cefixime 200mg 1-0-1 x 5 days\nTab Metrogyl 400mg 1-1-1 x 5 days\nTab Paracetamol 650mg SOS',
      course: 'Admitted with acute lower quadrant pain. Emergency appendectomy done. Post-op recovery satisfactory.',
      comments: 'Suture removal on Day 8 in Surgical OPD.'
    },
    copd: {
      type: 'Normal',
      icd: 'J44.1',
      icdDesc: 'Chronic obstructive pulmonary disease with acute exacerbation',
      pastMedical: 'Known case of COPD / Chronic Bronchitis x 8 years.',
      surgicalHistory: 'Nil previous surgeries.',
      rx: 'Inhaler Budecort 200mcg (2 puffs twice daily)\nInhaler Asthalin (2 puffs SOS)\nTab Deriphyllin 150mg 1-0-1 x 10 days\nTab Azithromycin 500mg OD x 3 days',
      course: 'Treated with nebulization, IV hydrocortisone, antibiotics, and oxygen support. Wheezing cleared. SpO2 96% on room air.',
      comments: 'Avoid exposure to dust and smoke. Chest physio advised. Review in Pulmonology OPD after 1 week.'
    }
  };

  window.switchDischargeTab = function(tabName, btn) {
    document.querySelectorAll('.ipd-distab-pane').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.ipd-distab-btn').forEach(b => {
      b.style.background = '#e2e8f0';
      b.style.color = '#334155';
    });

    const target = document.getElementById('ipd-distab-' + tabName);
    if (target) target.style.display = 'block';
    if (btn) {
      btn.style.background = '#0f766e';
      btn.style.color = 'white';
    }
  };

  function initIpdDischargeTimestamps() {
    const today = new Date();
    const dStr = today.toISOString().split('T')[0];
    const tStr = today.toTimeString().substring(0, 5);

    const dD = document.getElementById('ipd-dis-date');
    const dT = document.getElementById('ipd-dis-time');
    if (dD && !dD.value) dD.value = dStr;
    if (dT && !dT.value) dT.value = tStr;
  }

  window.searchIpdPatientForDischarge = async function() {
    const ipdVal = (document.getElementById('ipd-dis-search-id').value || '').trim();
    if (!ipdVal) return alert('Enter IPD Number to search.');

    try {
      const res = await fetch(`/api/ipd/admissions?search=${encodeURIComponent(ipdVal)}`);
      const data = await res.json();
      const p = Array.isArray(data) ? data.find(x => String(x.ipdNumber || x.id) === ipdVal) : (data.patient || data);
      if (!p) return alert('No admitted patient found for IPD: ' + ipdVal);

      document.getElementById('ipd-dis-arrival').innerText = p.admissionDate || p.arrivalDate || '--';
      document.getElementById('ipd-dis-doa').innerText = p.admissionDate || p.arrivalDate || '--';
      document.getElementById('ipd-dis-meta-no').innerText = p.ipdNumber || ipdVal;
      document.getElementById('ipd-dis-meta-occu').innerText = `${p.wardCategory || 'Ward'} - Bed ${p.unitBedNo || '1'}`;
      document.getElementById('ipd-dis-meta-name').innerText = p.patientName || '--';
      document.getElementById('ipd-dis-meta-bed').innerText = `${p.wardCategory || '--'} / ${p.unitBedNo || '--'}`;
      document.getElementById('ipd-dis-meta-guardian').innerText = p.guardianName || p.relativeName || '--';
      document.getElementById('ipd-dis-meta-dept').innerText = p.department || '--';
      document.getElementById('ipd-dis-meta-age-gen').innerText = `${p.age || '--'}Y / ${p.gender || '--'}`;
      document.getElementById('ipd-dis-meta-doc').innerText = p.consultingDoctor ? `Dr. ${p.consultingDoctor}` : '--';

      initIpdDischargeTimestamps();
    } catch(err) {
      console.error(err);
      alert('Error fetching patient data for Discharge.');
    }
  };

  window.applyIpdDischargeTemplate = function(key) {
    if (!key || !ipdDischargeTemplates[key]) return;
    const t = ipdDischargeTemplates[key];

    document.getElementById('ipd-dis-type').value = t.type || 'Normal';
    document.getElementById('ipd-dis-icd').value = t.icd || '';
    document.getElementById('ipd-dis-icd-desc').value = t.icdDesc || '';
    document.getElementById('ipd-dis-past-medical').value = t.pastMedical || '';
    document.getElementById('ipd-dis-surgical-history').value = t.surgicalHistory || '';
    document.getElementById('ipd-dis-rx').value = t.rx || '';
    document.getElementById('ipd-dis-course').value = t.course || '';
    document.getElementById('ipd-dis-comments').value = t.comments || '';
  };

  // Initialize and load any hospital-saved templates from browser storage
  function loadHospitalDischargeTemplates() {
    const sel = document.getElementById('ipd-dis-template-select');
    if (!sel) return;

    const saved = JSON.parse(localStorage.getItem('hims_discharge_templates') || '{}');
    Object.assign(ipdDischargeTemplates, saved);

    // Populate dropdown with custom saved templates
    Object.keys(saved).forEach(key => {
      if (!Array.from(sel.options).some(o => o.value === key)) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.innerText = saved[key].displayName || key;
        sel.appendChild(opt);
      }
    });
  }

  // Save new custom template locally so any hospital can configure their own list
  window.saveIpdDischargeCustomTemplate = function() {
    const tName = (document.getElementById('ipd-dis-new-template-name').value || '').trim();
    if (!tName) return alert('Enter a template name to save (e.g., Arthroscopy, Dengue Routine).');

    const newKey = 'custom_' + Date.now();
    const templateData = {
      displayName: tName,
      type: document.getElementById('ipd-dis-type').value,
      icd: document.getElementById('ipd-dis-icd').value,
      icdDesc: document.getElementById('ipd-dis-icd-desc').value,
      pastMedical: document.getElementById('ipd-dis-past-medical').value,
      surgicalHistory: document.getElementById('ipd-dis-surgical-history').value,
      rx: document.getElementById('ipd-dis-rx').value,
      course: document.getElementById('ipd-dis-course').value,
      comments: document.getElementById('ipd-dis-comments').value
    };

    ipdDischargeTemplates[newKey] = templateData;

    // Persist to localStorage
    const saved = JSON.parse(localStorage.getItem('hims_discharge_templates') || '{}');
    saved[newKey] = templateData;
    localStorage.setItem('hims_discharge_templates', JSON.stringify(saved));

    // Append to select box
    const sel = document.getElementById('ipd-dis-template-select');
    const opt = document.createElement('option');
    opt.value = newKey;
    opt.innerText = tName;
    sel.appendChild(opt);
    sel.value = newKey;

    document.getElementById('ipd-dis-new-template-name').value = '';
    alert(`Template "${tName}" saved! Any doctor in this hospital can now select it.`);
  };

  // Run on page load
  document.addEventListener('DOMContentLoaded', loadHospitalDischargeTemplates);

  window.clearIpdDischargeForm = function() {
    document.getElementById('ipd-dis-search-id').value = '';
    ['ipd-dis-arrival', 'ipd-dis-doa', 'ipd-dis-meta-no', 'ipd-dis-meta-occu', 'ipd-dis-meta-name', 
     'ipd-dis-meta-bed', 'ipd-dis-meta-guardian', 'ipd-dis-meta-dept', 'ipd-dis-meta-age-gen', 'ipd-dis-meta-doc'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerText = '--';
    });

    document.querySelectorAll('#ipd-subview-discharge input:not([type="button"])').forEach(i => i.value = '');
    document.querySelectorAll('#ipd-subview-discharge textarea').forEach(t => t.value = '');
    document.getElementById('ipd-dis-template-select').value = '';
  };

  window.submitIpdDischargeRecord = function() {
    const pName = document.getElementById('ipd-dis-meta-name').innerText;
    const ipd = document.getElementById('ipd-dis-meta-no').innerText;
    if (!pName || pName === '--') return alert('Please search and select an admitted patient first.');

    const dType = document.getElementById('ipd-dis-type').value;
    const dDate = document.getElementById('ipd-dis-date').value || new Date().toISOString().split('T')[0];

    alert(`Discharge summary generated successfully!\nPatient: ${pName} (IPD: ${ipd})\nType: ${dType}\nDate: ${dDate}`);
  };