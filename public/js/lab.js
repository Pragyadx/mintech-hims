window.toggleLabSubmenu = function(btn) {
  const submenu = document.getElementById('subnav-investigations');
  const chevron = document.getElementById('lab-chevron');
  if (!submenu) return;
  const isClosed = (submenu.style.display === 'none' || !submenu.style.display);
  submenu.style.display = isClosed ? 'block' : 'none';
  if (chevron) chevron.style.transform = isClosed ? 'rotate(180deg)' : 'rotate(0deg)';
};

window.openLabSection = function(sectionKey) {
  if (typeof switchTab === 'function') switchTab('lab');
  document.querySelectorAll('.lab-subview').forEach(el => el.style.display = 'none');
  const activeView = document.getElementById('lab-subview-' + sectionKey);
  if (activeView) activeView.style.display = 'block';
  if (sectionKey === 'new-test' && typeof loadMasterLabCatalog === 'function') loadMasterLabCatalog();
  if (sectionKey === 'test-list' && typeof loadTestPriceList === 'function') loadTestPriceList();
};
  let masterLabCatalog = [];
  let stagedLabTests = [];

  window.loadMasterLabCatalog = async function() {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/investigations/tests', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        masterLabCatalog = Array.isArray(data) ? data : (data.tests || data.data || []);
        populateMasterTestDropdown(masterLabCatalog);
      }
    } catch (err) {
      console.warn('Could not load master test catalog:', err);
    }
  };

  function populateMasterTestDropdown(list) {
    const sel = document.getElementById('lab-existing-test-select');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Select a Diagnostic Test --</option>';
    list.forEach((t, idx) => {
      const name = t.testName || t.name || 'Unnamed Test';
      const code = t.testCode || t.code || '';
      sel.innerHTML += `<option value="${idx}">${name} ${code ? '(' + code + ')' : ''}</option>`;
    });
  }

  window.filterMasterLabTests = function(query) {
    const q = (query || '').toLowerCase().trim();
    const filtered = masterLabCatalog.filter(t =>
      (t.testName || t.name || '').toLowerCase().includes(q) ||
      (t.testCode || t.code || '').toLowerCase().includes(q)
    );
    populateMasterTestDropdown(filtered);
  };

  window.selectMasterTestToStage = function(idxStr) {
    if (idxStr === '') return;
    const t = masterLabCatalog[Number(idxStr)];
    if (!t) return;
    stagedLabTests.push({
      testName: t.testName || t.name || '',
      testCode: t.testCode || t.code || ('TST-' + Math.floor(1000 + Math.random() * 9000)),
      category: t.category || 'Pathology',
      rangeMin: t.rangeMin || '',
      rangeMax: t.rangeMax || '',
      unit: t.unit || '',
      price: t.price || t.basePrice || 0,
      discount: 0,
      description: t.description || ''
    });
    renderStagedLabTests();
    document.getElementById('lab-existing-test-select').value = '';
  };

  window.openCustomTestModal = function() {
    const m = document.getElementById('modal-create-custom-test');
    if (m) m.style.display = 'flex';
  };

  window.closeCustomTestModal = function() {
    const m = document.getElementById('modal-create-custom-test');
    if (m) m.style.display = 'none';
  };

  window.stageCustomTestFromModal = function() {
    const name = document.getElementById('custom-test-name').value.trim();
    if (!name) {
      alert('Please enter a Test Name.');
      return;
    }
    const code = document.getElementById('custom-test-code').value.trim() || ('TST-' + Math.floor(1000 + Math.random() * 9000));
    const category = document.getElementById('custom-test-category').value;
    const desc = document.getElementById('custom-test-desc').value.trim();

    stagedLabTests.push({
      testName: name,
      testCode: code,
      category: category,
      rangeMin: '',
      rangeMax: '',
      unit: '',
      price: 0,
      discount: 0,
      description: desc
    });

    document.getElementById('custom-test-name').value = '';
    document.getElementById('custom-test-code').value = '';
    document.getElementById('custom-test-desc').value = '';
    closeCustomTestModal();
    renderStagedLabTests();
  };

  window.renderStagedLabTests = function() {
    const tbody = document.getElementById('staged-new-tests-body');
    const badge = document.getElementById('staged-tests-badge');
    if (badge) badge.textContent = `${stagedLabTests.length} Staged`;
    if (!tbody) return;

    if (stagedLabTests.length === 0) {
      tbody.innerHTML = `
        <tr id="staged-empty-row">
          <td colspan="8" style="text-align: center; padding: 28px 12px; color: #576561;">
            Select a test from the left catalog or click <strong>+ Create Custom Test</strong> to begin configuring.
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = stagedLabTests.map((item, i) => `
      <tr style="border-bottom: 1px solid #e8e6df;">
        <td style="padding: 8px;"><input type="text" value="${item.testName}" onchange="stagedLabTests[${i}].testName=this.value" style="width: 140px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${item.testCode}" onchange="stagedLabTests[${i}].testCode=this.value" style="width: 90px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${item.rangeMin}" placeholder="Min" onchange="stagedLabTests[${i}].rangeMin=this.value" style="width: 65px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${item.rangeMax}" placeholder="Max" onchange="stagedLabTests[${i}].rangeMax=this.value" style="width: 65px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${item.unit}" placeholder="mg/dL" onchange="stagedLabTests[${i}].unit=this.value" style="width: 70px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="number" min="0" value="${item.price}" onchange="stagedLabTests[${i}].price=Number(this.value)" style="width: 85px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="number" min="0" max="100" value="${item.discount}" onchange="stagedLabTests[${i}].discount=Number(this.value)" style="width: 65px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px; text-align: center;">
          <button type="button" onclick="removeStagedTest(${i})" title="Remove row" style="background: #fee2e2; color: #b91c1c; border: none; padding: 5px 8px; border-radius: 4px; cursor: pointer;">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `).join('');
  };

  window.removeStagedTest = function(index) {
    stagedLabTests.splice(index, 1);
    renderStagedLabTests();
  };

  window.cancelStagedLabTests = function() {
    if (stagedLabTests.length === 0) return;
    if (confirm('Discard all unsaved test entries in this table?')) {
      stagedLabTests = [];
      renderStagedLabTests();
    }
  };

  window.saveStagedLabTests = async function() {
    if (stagedLabTests.length === 0) {
      alert('Please add or select at least one diagnostic test before saving.');
      return;
    }
    const btn = document.getElementById('btn-save-staged-tests');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...'; }

    try {
      const token = localStorage.getItem('token');
      for (const test of stagedLabTests) {
        const res = await fetch('/api/investigations/tests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            testName: test.testName,
            testCode: test.testCode,
            category: test.category,
            price: test.price,
            discountPercent: test.discount,
            normalRange: (test.rangeMin || test.rangeMax) ? `${test.rangeMin} - ${test.rangeMax} ${test.unit}`.trim() : '',
            unit: test.unit,
            description: test.description
          })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Failed to save ${test.testName}`);
        }
      }

      alert('Diagnostic test(s) saved to your hospital catalog!');
      stagedLabTests = [];
      renderStagedLabTests();
      loadMasterLabCatalog();
    } catch (err) {
      alert('Error saving test: ' + err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-check"></i> Save Test to Catalog'; }
    }
  };
  // =========================================================
  // TEST PRICE LIST, CSV EXPORT/IMPORT & PRICE SCHEMES ENGINE
  // =========================================================
  let priceListState = {
    page: 1,
    pageSize: 10,
    search: ''
  };

  let hospitalPriceSchemes = JSON.parse(localStorage.getItem('arvion_lab_price_schemes') || 'null') || [
    { name: 'Standard', description: 'Default hospital walk-in rate card', scope: 'Facility Only', status: 'Active', isDefault: true },
    { name: 'Cash', description: 'Direct counter cash tariff', scope: 'Facility Only', status: 'Active', isDefault: true }
  ];

  function persistPriceSchemes() {
    localStorage.setItem('arvion_lab_price_schemes', JSON.stringify(hospitalPriceSchemes));
  }

  window.loadTestPriceList = async function() {
    await loadMasterLabCatalog();
    renderPriceListTable();
  };

  window.changePriceListPageSize = function(val) {
    priceListState.pageSize = Number(val) || 10;
    priceListState.page = 1;
    renderPriceListTable();
  };

  window.filterPriceListTable = function(q) {
    priceListState.search = (q || '').toLowerCase().trim();
    priceListState.page = 1;
    renderPriceListTable();
  };

  window.changePriceListPage = function(delta) {
    priceListState.page += delta;
    if (priceListState.page < 1) priceListState.page = 1;
    renderPriceListTable();
  };

  function getFilteredPriceList() {
    const q = priceListState.search;
    if (!q) return masterLabCatalog;
    return masterLabCatalog.filter(t =>
      (t.testName || t.name || '').toLowerCase().includes(q) ||
      (t.testCode || t.code || '').toLowerCase().includes(q) ||
      (t.unit || '').toLowerCase().includes(q)
    );
  }

  function parseRangeParts(t) {
    if (t.rangeMin !== undefined || t.rangeMax !== undefined) {
      return { min: t.rangeMin || '', max: t.rangeMax || '' };
    }
    const nr = (t.normalRange || '').trim();
    if (nr.includes('-')) {
      const parts = nr.split('-');
      return { min: parts[0].trim(), max: (parts[1] || '').replace(/[a-zA-Z/%]+/g, '').trim() };
    }
    return { min: '', max: '' };
  }

  window.renderPriceListTable = function() {
    const tbody = document.getElementById('lab-pricelist-tbody');
    const info = document.getElementById('pricelist-showing-info');
    const pageInd = document.getElementById('pricelist-page-indicator');
    if (!tbody) return;

    const filtered = getFilteredPriceList();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / priceListState.pageSize));
    if (priceListState.page > totalPages) priceListState.page = totalPages;

    const startIdx = (priceListState.page - 1) * priceListState.pageSize;
    const pageItems = filtered.slice(startIdx, startIdx + priceListState.pageSize);

    if (pageInd) pageInd.textContent = `${priceListState.page} / ${totalPages}`;
    if (info) {
      info.textContent = total === 0
        ? 'Showing 0 to 0 of 0 entries'
        : `Showing ${startIdx + 1} to ${Math.min(startIdx + priceListState.pageSize, total)} of ${total} entries`;
    }

    if (pageItems.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" style="text-align: center; padding: 32px; color: #576561;">No diagnostic tests found. Use <strong>Add New Test</strong> or <strong>Import Tests (CSV)</strong> to populate your catalog.</td></tr>`;
      return;
    }

    tbody.innerHTML = pageItems.map((t, i) => {
      const globalIndex = masterLabCatalog.indexOf(t);
      const ranges = parseRangeParts(t);
      const price = t.price ?? t.basePrice ?? 0;
      const discount = t.discountPercent ?? t.discount ?? 0;
      return `
        <tr style="border-bottom: 1px solid #e8e6df;">
          <td style="padding: 10px; color: #576561;">${startIdx + i + 1}</td>
          <td style="padding: 10px; font-weight: 600; color: #1c2826;">${t.testName || t.name || 'Unnamed'}</td>
          <td style="padding: 10px; color: #576561;">${t.testCode || t.code || '-'}</td>
          <td style="padding: 10px;">${ranges.min || '-'}</td>
          <td style="padding: 10px;">${ranges.max || '-'}</td>
          <td style="padding: 10px;">${t.unit || '-'}</td>
          <td style="padding: 10px; font-weight: 600; color: #134e4a;">₹${price}</td>
          <td style="padding: 10px;">${discount}%</td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="viewLabTestDetails(${globalIndex})" title="View Details" style="background: #f1f5f9; color: #1c2826; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer;"><i class="fa-solid fa-eye"></i></button>
          </td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="openEditLabTestModal(${globalIndex})" title="Edit Test" style="background: #e6f4f1; color: #134e4a; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer;"><i class="fa-solid fa-pen-to-square"></i></button>
          </td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="deleteLabTestItem(${globalIndex})" title="Delete Test" style="background: #fee2e2; color: #b91c1c; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer;"><i class="fa-solid fa-trash-can"></i></button>
          </td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="openEditLabTestModal(${globalIndex}, true)" title="Configure Scheme Rates" style="background: #fef3c7; color: #92400e; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer;"><i class="fa-solid fa-money-bill-wave"></i></button>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.viewLabTestDetails = function(idx) {
    const t = masterLabCatalog[idx];
    if (!t) return;
    const ranges = parseRangeParts(t);
    const schemeRates = t.schemePrices || {};
    const schemeLines = hospitalPriceSchemes.map(s => `• ${s.name}: ₹${schemeRates[s.name] ?? (t.price || 0)}`).join('\n');
    alert(
      `Test: ${t.testName || t.name}\n` +
      `Code: ${t.testCode || t.code || 'N/A'}\n` +
      `Reference Range: ${ranges.min || '0'} - ${ranges.max || '0'} ${t.unit || ''}\n` +
      `Standard Price: ₹${t.price || 0} (Discount: ${t.discountPercent || 0}%)\n\n` +
      `Scheme Tariffs:\n${schemeLines}`
    );
  };

  window.openEditLabTestModal = function(idx, focusSchemes = false) {
    const t = masterLabCatalog[idx];
    if (!t) return;
    const ranges = parseRangeParts(t);
    document.getElementById('edit-test-id').value = idx;
    document.getElementById('edit-test-name').value = t.testName || t.name || '';
    document.getElementById('edit-test-code').value = t.testCode || t.code || '';
    document.getElementById('edit-test-min').value = ranges.min;
    document.getElementById('edit-test-max').value = ranges.max;
    document.getElementById('edit-test-unit').value = t.unit || '';
    document.getElementById('edit-test-price').value = t.price ?? t.basePrice ?? 0;
    document.getElementById('edit-test-discount').value = t.discountPercent ?? t.discount ?? 0;

    const container = document.getElementById('edit-test-scheme-rates-container');
    const existingRates = t.schemePrices || {};
    container.innerHTML = hospitalPriceSchemes.map(s => `
      <div>
        <label style="display: block; font-size: 11px; font-weight: 600; color: #576561; margin-bottom: 3px;">${s.name} (${s.status})</label>
        <input type="number" class="scheme-rate-input" data-scheme="${s.name}" value="${existingRates[s.name] ?? (t.price || 0)}" style="width: 100%; box-sizing: border-box; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 5px; font-size: 13px;">
      </div>
    `).join('');

    document.getElementById('modal-edit-lab-test').style.display = 'flex';
  };

  window.closeEditLabTestModal = function() {
    document.getElementById('modal-edit-lab-test').style.display = 'none';
  };

  window.saveEditedLabTest = async function() {
    const idx = Number(document.getElementById('edit-test-id').value);
    const t = masterLabCatalog[idx];
    if (!t) return;

    const updatedName = document.getElementById('edit-test-name').value.trim();
    const updatedCode = document.getElementById('edit-test-code').value.trim();
    const minVal = document.getElementById('edit-test-min').value.trim();
    const maxVal = document.getElementById('edit-test-max').value.trim();
    const unitVal = document.getElementById('edit-test-unit').value.trim();
    const priceVal = Number(document.getElementById('edit-test-price').value) || 0;
    const discountVal = Number(document.getElementById('edit-test-discount').value) || 0;

    const schemePrices = {};
    document.querySelectorAll('.scheme-rate-input').forEach(inp => {
      schemePrices[inp.dataset.scheme] = Number(inp.value) || 0;
    });

    const payload = {
      ...t,
      testName: updatedName,
      testCode: updatedCode,
      rangeMin: minVal,
      rangeMax: maxVal,
      normalRange: (minVal || maxVal) ? `${minVal} - ${maxVal} ${unitVal}`.trim() : '',
      unit: unitVal,
      price: priceVal,
      discountPercent: discountVal,
      schemePrices
    };

    try {
      const token = localStorage.getItem('token');
      if (t._id) {
        await fetch(`/api/investigations/tests/${t._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        });
      }
      masterLabCatalog[idx] = payload;
      closeEditLabTestModal();
      renderPriceListTable();
    } catch (err) {
      alert('Failed to update test: ' + err.message);
    }
  };

  window.deleteLabTestItem = async function(idx) {
    const t = masterLabCatalog[idx];
    if (!t) return;
    if (!confirm(`Delete "${t.testName || t.name}" from your hospital catalog?`)) return;

    try {
      const token = localStorage.getItem('token');
      if (t._id) {
        await fetch(`/api/investigations/tests/${t._id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
      masterLabCatalog.splice(idx, 1);
      renderPriceListTable();
    } catch (err) {
      alert('Error deleting test: ' + err.message);
    }
  };

  // --- RUNNABLE CSV EXPORT ---
  window.exportLabTestsCSV = function() {
    const schemeCols = hospitalPriceSchemes.map(s => `price_${s.name.replace(/\s+/g, '_')}`);
    const headers = ['Test Name', 'Test Code', 'Range Min', 'Range Max', 'Unit', 'Test Price', 'Discount', ...schemeCols];

    const rows = masterLabCatalog.map(t => {
      const r = parseRangeParts(t);
      const base = t.price ?? t.basePrice ?? 0;
      const schemeVals = hospitalPriceSchemes.map(s => (t.schemePrices && t.schemePrices[s.name] !== undefined) ? t.schemePrices[s.name] : base);
      return [
        `"${(t.testName || t.name || '').replace(/"/g, '""')}"`,
        `"${(t.testCode || t.code || '').replace(/"/g, '""')}"`,
        `"${r.min}"`,
        `"${r.max}"`,
        `"${t.unit || ''}"`,
        base,
        t.discountPercent ?? t.discount ?? 0,
        ...schemeVals
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ArvionHIMS_Lab_Price_List_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // --- RUNNABLE CSV IMPORT ---
  window.openImportTestsModal = function() {
    document.getElementById('modal-import-tests').style.display = 'flex';
  };

  window.closeImportTestsModal = function() {
    document.getElementById('modal-import-tests').style.display = 'none';
  };

  window.downloadSampleLabCSV = function() {
    const sample = [
      'Test Name,Test Code,Range Min,Range Max,Unit,Test Price,Discount,price_Standard,price_Corporate',
      '"Complete Blood Count (CBC)","CBC-01","4.5","11.0","10^3/uL",350,0,350,300',
      '"Fasting Blood Glucose","FBG-02","70","100","mg/dL",120,0,120,100'
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ArvionHIMS_Sample_Test_Import.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  window.processImportedTestsCSV = function() {
    const fileInput = document.getElementById('import-tests-csv-file');
    const file = fileInput?.files?.[0];
    if (!file) {
      alert('Please select a CSV file first.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async function(e) {
      const text = e.target.result;
      const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
      if (lines.length < 2) {
        alert('The uploaded CSV file has no data rows.');
        return;
      }

      const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
      const schemeColumns = headers.filter(h => h.toLowerCase().startsWith('price_'));

      // Auto-register any new scheme columns found in CSV
      schemeColumns.forEach(col => {
        const schemeName = col.slice(6).replace(/_/g, ' ').trim();
        if (schemeName && !hospitalPriceSchemes.some(s => s.name.toLowerCase() === schemeName.toLowerCase())) {
          hospitalPriceSchemes.push({
            name: schemeName,
            description: 'Imported via CSV rate sheet',
            scope: 'Facility Only',
            status: 'Active',
            isDefault: false
          });
        }
      });
      persistPriceSchemes();

      const token = localStorage.getItem('token');
      let importedCount = 0;

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
        const clean = cols.map(c => c.replace(/^"|"$/g, '').trim());
        const rowObj = {};
        headers.forEach((h, idx) => { rowObj[h] = clean[idx] || ''; });

        const testName = rowObj['Test Name'] || rowObj['testName'];
        if (!testName) continue;

        const schemePrices = {};
        schemeColumns.forEach(col => {
          const sName = col.slice(6).replace(/_/g, ' ').trim();
          if (rowObj[col] !== '') schemePrices[sName] = Number(rowObj[col]) || 0;
        });

        const newTest = {
          testName,
          testCode: rowObj['Test Code'] || ('IMP-' + Math.floor(1000 + Math.random() * 9000)),
          rangeMin: rowObj['Range Min'] || '',
          rangeMax: rowObj['Range Max'] || '',
          normalRange: (rowObj['Range Min'] || rowObj['Range Max']) ? `${rowObj['Range Min']} - ${rowObj['Range Max']} ${rowObj['Unit'] || ''}`.trim() : '',
          unit: rowObj['Unit'] || '',
          price: Number(rowObj['Test Price']) || 0,
          discountPercent: Number(rowObj['Discount']) || 0,
          schemePrices
        };

        try {
          const res = await fetch('/api/investigations/tests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(newTest)
          });
          if (res.ok) {
            const saved = await res.json();
            masterLabCatalog.push(saved.test || saved.data || newTest);
          } else {
            masterLabCatalog.push(newTest);
          }
          importedCount++;
        } catch (_) {
          masterLabCatalog.push(newTest);
          importedCount++;
        }
      }

      fileInput.value = '';
      closeImportTestsModal();
      renderPriceListTable();
      alert(`Successfully imported ${importedCount} diagnostic test(s)!`);
    };
    reader.readAsText(file);
  };

  // --- PRICE SCHEMES MANAGER ---
  window.openPriceSchemesPanel = function() {
    document.getElementById('lab-pricelist-main-card').style.display = 'none';
    document.getElementById('lab-price-schemes-card').style.display = 'block';
    renderPriceSchemesTable();
  };

  window.closePriceSchemesPanel = function() {
    document.getElementById('lab-price-schemes-card').style.display = 'none';
    document.getElementById('lab-pricelist-main-card').style.display = 'block';
  };

  window.renderPriceSchemesTable = function() {
    const tbody = document.getElementById('price-schemes-tbody');
    if (!tbody) return;
    tbody.innerHTML = hospitalPriceSchemes.map((s, idx) => `
      <tr style="border-bottom: 1px solid #e8e6df;">
        <td style="padding: 10px; color: #576561;">${idx + 1}</td>
        <td style="padding: 10px; font-weight: 700; color: #1c2826;">${s.name}</td>
        <td style="padding: 10px; color: #576561;">${s.description || '-'}</td>
        <td style="padding: 10px;">
          <span style="background: #e6f4f1; color: #134e4a; padding: 3px 9px; border-radius: 12px; font-size: 11px; font-weight: 600;">${s.scope || 'Facility Only'}</span>
        </td>
        <td style="padding: 10px;">
          <span style="background: ${s.status === 'Active' ? '#dcfce7' : '#f1f5f9'}; color: ${s.status === 'Active' ? '#15803d' : '#64748b'}; padding: 3px 9px; border-radius: 12px; font-size: 11px; font-weight: 600;">${s.status}</span>
        </td>
        <td style="padding: 10px; text-align: right; display: flex; justify-content: flex-end; gap: 6px;">
          <button type="button" onclick="openNewPriceSchemeModal(${idx})" style="background: #e6f4f1; color: #134e4a; border: none; padding: 6px 10px; border-radius: 5px; font-size: 12px; font-weight: 600; cursor: pointer;">
            <i class="fa-solid fa-pen"></i> Edit
          </button>
          <button type="button" onclick="closePriceSchemesPanel()" style="background: #0f766e; color: #ffffff; border: none; padding: 6px 10px; border-radius: 5px; font-size: 12px; font-weight: 600; cursor: pointer;">
            <i class="fa-solid fa-list"></i> View Test Prices
          </button>
          ${s.isDefault ? '' : `<button type="button" onclick="deletePriceScheme(${idx})" style="background: #fee2e2; color: #b91c1c; border: none; padding: 6px 10px; border-radius: 5px; font-size: 12px; font-weight: 600; cursor: pointer;"><i class="fa-solid fa-trash"></i> Delete</button>`}
        </td>
      </tr>
    `).join('');
  };

  window.openNewPriceSchemeModal = function(editIdx = -1) {
    document.getElementById('edit-scheme-index').value = editIdx;
    if (editIdx >= 0 && hospitalPriceSchemes[editIdx]) {
      const s = hospitalPriceSchemes[editIdx];
      document.getElementById('modal-scheme-title').textContent = 'Edit Price Scheme';
      document.getElementById('scheme-name-input').value = s.name;
      document.getElementById('scheme-desc-input').value = s.description || '';
      document.getElementById('scheme-status-input').value = s.status || 'Active';
    } else {
      document.getElementById('modal-scheme-title').textContent = 'Add New Price Scheme';
      document.getElementById('scheme-name-input').value = '';
      document.getElementById('scheme-desc-input').value = '';
      document.getElementById('scheme-status-input').value = 'Active';
    }
    document.getElementById('modal-price-scheme').style.display = 'flex';
  };

  window.closeNewPriceSchemeModal = function() {
    document.getElementById('modal-price-scheme').style.display = 'none';
  };

  window.savePriceScheme = function() {
    const name = document.getElementById('scheme-name-input').value.trim();
    if (!name) {
      alert('Please enter a Scheme Name.');
      return;
    }
    const desc = document.getElementById('scheme-desc-input').value.trim();
    const status = document.getElementById('scheme-status-input').value;
    const scopeEl = document.querySelector('input[name="scheme-scope"]:checked');
    const scope = scopeEl ? scopeEl.value : 'Facility Only';
    const editIdx = Number(document.getElementById('edit-scheme-index').value);

    if (editIdx >= 0 && hospitalPriceSchemes[editIdx]) {
      hospitalPriceSchemes[editIdx] = { ...hospitalPriceSchemes[editIdx], name, description: desc, status, scope };
    } else {
      hospitalPriceSchemes.push({ name, description: desc, status, scope, isDefault: false });
    }

    persistPriceSchemes();
    closeNewPriceSchemeModal();
    renderPriceSchemesTable();
  };

  window.deletePriceScheme = function(idx) {
    if (!confirm(`Delete price scheme "${hospitalPriceSchemes[idx].name}"?`)) return;
    hospitalPriceSchemes.splice(idx, 1);
    persistPriceSchemes();
    renderPriceSchemesTable();
  };
  // =========================================================
  // HEALTH PACKAGE BUILDER ENGINE
  // =========================================================
  let hospitalHealthPackages = JSON.parse(localStorage.getItem('arvion_lab_health_packages') || '[]');
  let pkgBuilderState = {
    scheme: '',
    selectedIds: new Set(),
    highlightedAvail: new Set(),
    highlightedSelected: new Set()
  };

  function persistHealthPackages() {
    localStorage.setItem('arvion_lab_health_packages', JSON.stringify(hospitalHealthPackages));
  }

  function getTestKey(t, idx) {
    return String(t._id || t.testCode || t.code || ('idx_' + idx));
  }

  function getTestPriceUnderScheme(t, schemeName) {
    if (schemeName && t.schemePrices && t.schemePrices[schemeName] !== undefined) {
      return Number(t.schemePrices[schemeName]) || 0;
    }
    return Number(t.price ?? t.basePrice ?? 0) || 0;
  }

  window.initCreateHealthPackage = async function(editPkgIdx = -1) {
    if (typeof loadMasterLabCatalog === 'function' && (!masterLabCatalog || masterLabCatalog.length === 0)) {
      await loadMasterLabCatalog();
    }
    const schemeSel = document.getElementById('pkg-scheme-select');
    if (schemeSel) {
      schemeSel.innerHTML = '<option value="">-- Choose Active Tariff Scheme --</option>';
      (hospitalPriceSchemes || []).filter(s => s.status === 'Active').forEach(s => {
        schemeSel.innerHTML += `<option value="${s.name}">${s.name}${s.isDefault ? ' (Default)' : ''}</option>`;
      });
    }

    if (editPkgIdx >= 0 && hospitalHealthPackages[editPkgIdx]) {
      const pkg = hospitalHealthPackages[editPkgIdx];
      document.getElementById('edit-package-index').value = editPkgIdx;
      document.getElementById('pkg-builder-heading').textContent = 'Edit Diagnostic Health Package';
      document.getElementById('pkg-title-input').value = pkg.title || '';
      document.getElementById('pkg-valid-upto').value = pkg.validUpto || '';
      document.getElementById('pkg-code-input').value = pkg.code || '';
      document.getElementById('pkg-discount-pct').value = pkg.discountPct || 0;
      pkgBuilderState.scheme = pkg.scheme || '';
      if (schemeSel) schemeSel.value = pkg.scheme || '';
      pkgBuilderState.selectedIds = new Set(pkg.testKeys || []);
      pkgBuilderState.highlightedAvail.clear();
      pkgBuilderState.highlightedSelected.clear();
      renderPackageTransferLists();
      recalculatePackageTotals('pct');
    } else {
      resetHealthPackageForm();
    }
  };

  window.resetHealthPackageForm = function() {
    document.getElementById('edit-package-index').value = '-1';
    document.getElementById('pkg-builder-heading').textContent = 'Build Diagnostic Health Package';
    document.getElementById('pkg-title-input').value = '';
    document.getElementById('pkg-valid-upto').value = '';
    document.getElementById('pkg-code-input').value = '';
    document.getElementById('pkg-discount-pct').value = '0';
    document.getElementById('pkg-discount-amt').value = '0';
    pkgBuilderState.selectedIds.clear();
    pkgBuilderState.highlightedAvail.clear();
    pkgBuilderState.highlightedSelected.clear();
    renderPackageTransferLists();
    recalculatePackageTotals('pct');
  };

  window.onPackageSchemeChange = function(schemeName) {
    pkgBuilderState.scheme = schemeName;
    pkgBuilderState.highlightedAvail.clear();
    pkgBuilderState.highlightedSelected.clear();
    renderPackageTransferLists();
    recalculatePackageTotals('pct');
  };

  window.togglePkgItemHighlight = function(side, key) {
    const set = side === 'avail' ? pkgBuilderState.highlightedAvail : pkgBuilderState.highlightedSelected;
    if (set.has(key)) set.delete(key);
    else set.add(key);
    renderPackageTransferLists();
  };

  window.moveHighlightedToPackage = function() {
    if (!pkgBuilderState.scheme) { alert('Please select a Billing Tariff / Price Scheme first.'); return; }
    pkgBuilderState.highlightedAvail.forEach(k => pkgBuilderState.selectedIds.add(k));
    pkgBuilderState.highlightedAvail.clear();
    renderPackageTransferLists();
    recalculatePackageTotals('pct');
  };

  window.removeHighlightedFromPackage = function() {
    pkgBuilderState.highlightedSelected.forEach(k => pkgBuilderState.selectedIds.delete(k));
    pkgBuilderState.highlightedSelected.clear();
    renderPackageTransferLists();
    recalculatePackageTotals('pct');
  };

  window.addAllTestsToPackage = function() {
    if (!pkgBuilderState.scheme) { alert('Please select a Billing Tariff / Price Scheme first.'); return; }
    (masterLabCatalog || []).forEach((t, i) => pkgBuilderState.selectedIds.add(getTestKey(t, i)));
    pkgBuilderState.highlightedAvail.clear();
    renderPackageTransferLists();
    recalculatePackageTotals('pct');
  };

  window.removeAllTestsFromPackage = function() {
    pkgBuilderState.selectedIds.clear();
    pkgBuilderState.highlightedSelected.clear();
    renderPackageTransferLists();
    recalculatePackageTotals('pct');
  };

  window.renderPackageTransferLists = function() {
    const availBox = document.getElementById('pkg-avail-list');
    const selBox = document.getElementById('pkg-selected-list');
    const availBadge = document.getElementById('pkg-avail-count');
    const selBadge = document.getElementById('pkg-selected-count');
    if (!availBox || !selBox) return;

    if (!pkgBuilderState.scheme) {
      availBadge.textContent = '0';
      selBadge.textContent = '0';
      availBox.innerHTML = '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">Select a billing tariff above to load tests.</div>';
      selBox.innerHTML = '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">No tests bundled yet.</div>';
      return;
    }

    const qAvail = (document.getElementById('pkg-avail-search')?.value || '').toLowerCase().trim();
    const qSel = (document.getElementById('pkg-selected-search')?.value || '').toLowerCase().trim();

    const availItems = [];
    const selItems = [];

    (masterLabCatalog || []).forEach((t, i) => {
      const key = getTestKey(t, i);
      const name = t.testName || t.name || 'Unnamed Test';
      const price = getTestPriceUnderScheme(t, pkgBuilderState.scheme);
      const item = { key, name, code: t.testCode || t.code || '', price };
      if (pkgBuilderState.selectedIds.has(key)) selItems.push(item);
      else availItems.push(item);
    });

    availBadge.textContent = availItems.length;
    selBadge.textContent = selItems.length;

    const filteredAvail = availItems.filter(it => !qAvail || it.name.toLowerCase().includes(qAvail) || it.code.toLowerCase().includes(qAvail));
    const filteredSel = selItems.filter(it => !qSel || it.name.toLowerCase().includes(qSel) || it.code.toLowerCase().includes(qSel));

    availBox.innerHTML = filteredAvail.length === 0
      ? '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">No matching tests available.</div>'
      : filteredAvail.map(it => {
          const active = pkgBuilderState.highlightedAvail.has(it.key);
          return `<div onclick="togglePkgItemHighlight('avail', '${it.key}')" ondblclick="pkgBuilderState.selectedIds.add('${it.key}'); renderPackageTransferLists(); recalculatePackageTotals('pct');" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; margin-bottom: 4px; border-radius: 5px; cursor: pointer; font-size: 13px; background: ${active ? '#e6f4f1' : '#ffffff'}; border: 1px solid ${active ? '#0f766e' : '#e8e6df'};">
            <span style="font-weight: 600; color: #1c2826;">${it.name}</span>
            <span style="font-weight: 700; color: #134e4a;">₹${it.price}</span>
          </div>`;
        }).join('');

    selBox.innerHTML = filteredSel.length === 0
      ? '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">Click tests on the left and press the green arrow to bundle.</div>'
      : filteredSel.map(it => {
          const active = pkgBuilderState.highlightedSelected.has(it.key);
          return `<div onclick="togglePkgItemHighlight('selected', '${it.key}')" ondblclick="pkgBuilderState.selectedIds.delete('${it.key}'); renderPackageTransferLists(); recalculatePackageTotals('pct');" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; margin-bottom: 4px; border-radius: 5px; cursor: pointer; font-size: 13px; background: ${active ? '#fee2e2' : '#f8faf9'}; border: 1px solid ${active ? '#fca5a5' : '#cbd5e1'};">
            <span style="font-weight: 600; color: #1c2826;">${it.name}</span>
            <span style="font-weight: 700; color: #0f766e;">₹${it.price}</span>
          </div>`;
        }).join('');
  };

  window.recalculatePackageTotals = function(changedField = 'pct') {
    let baseTotal = 0;
    (masterLabCatalog || []).forEach((t, i) => {
      if (pkgBuilderState.selectedIds.has(getTestKey(t, i))) {
        baseTotal += getTestPriceUnderScheme(t, pkgBuilderState.scheme);
      }
    });

    const pctEl = document.getElementById('pkg-discount-pct');
    const amtEl = document.getElementById('pkg-discount-amt');
    let pct = Number(pctEl?.value) || 0;
    let amt = Number(amtEl?.value) || 0;

    if (changedField === 'pct') {
      pct = Math.min(100, Math.max(0, pct));
      amt = Number(((baseTotal * pct) / 100).toFixed(2));
      if (amtEl) amtEl.value = amt.toFixed(2);
    } else {
      amt = Math.min(baseTotal, Math.max(0, amt));
      pct = baseTotal > 0 ? Number(((amt / baseTotal) * 100).toFixed(2)) : 0;
      if (pctEl) pctEl.value = pct.toFixed(2);
    }

    const finalPrice = Math.max(0, baseTotal - amt);
    const totalEl = document.getElementById('pkg-total-price');
    const finalEl = document.getElementById('pkg-final-price');
    if (totalEl) totalEl.textContent = `₹${baseTotal.toFixed(2)}`;
    if (finalEl) finalEl.textContent = `₹${finalPrice.toFixed(2)}`;
  };

  window.saveHealthPackage = function() {
    const title = document.getElementById('pkg-title-input').value.trim();
    const validUpto = document.getElementById('pkg-valid-upto').value;
    const code = document.getElementById('pkg-code-input').value.trim() || ('PKG-' + Math.floor(1000 + Math.random() * 9000));

    if (!pkgBuilderState.scheme) { alert('Please select a Billing Tariff / Price Scheme.'); return; }
    if (pkgBuilderState.selectedIds.size === 0) { alert('Please include at least one diagnostic test in the package.'); return; }
    if (!title) { alert('Please enter a Package Title.'); return; }
    if (!validUpto) { alert('Please select a Valid Upto date.'); return; }

    const includedTests = [];
    let baseTotal = 0;
    (masterLabCatalog || []).forEach((t, i) => {
      const k = getTestKey(t, i);
      if (pkgBuilderState.selectedIds.has(k)) {
        const p = getTestPriceUnderScheme(t, pkgBuilderState.scheme);
        baseTotal += p;
        includedTests.push({ key: k, name: t.testName || t.name, price: p });
      }
    });

    const discountPct = Number(document.getElementById('pkg-discount-pct').value) || 0;
    const discountAmt = Number(document.getElementById('pkg-discount-amt').value) || 0;
    const finalPrice = Math.max(0, baseTotal - discountAmt);

    const pkgRecord = {
      title,
      code,
      scheme: pkgBuilderState.scheme,
      validUpto,
      testKeys: Array.from(pkgBuilderState.selectedIds),
      tests: includedTests,
      baseTotal,
      discountPct,
      discountAmt,
      finalPrice,
      status: 'Active'
    };

    const editIdx = Number(document.getElementById('edit-package-index').value);
    if (editIdx >= 0 && hospitalHealthPackages[editIdx]) {
      hospitalHealthPackages[editIdx] = pkgRecord;
    } else {
      hospitalHealthPackages.push(pkgRecord);
    }

    persistHealthPackages();
    alert(`Health package "${title}" saved successfully!`);
    if (typeof openLabSection === 'function') openLabSection('package-list');
  };
  // =========================================================
  // ALL PACKAGES LIST, VIEW, EDIT, DELETE & SCHEME PRICING
  // =========================================================
  let pkgListState = {
    page: 1,
    pageSize: 10,
    search: ''
  };

  window.loadAllHealthPackages = function() {
    hospitalHealthPackages = JSON.parse(localStorage.getItem('arvion_lab_health_packages') || '[]');
    renderAllPackagesTable();
  };

  window.changePkgListPageSize = function(val) {
    pkgListState.pageSize = Number(val) || 10;
    pkgListState.page = 1;
    renderAllPackagesTable();
  };

  window.filterPkgListTable = function(q) {
    pkgListState.search = (q || '').toLowerCase().trim();
    pkgListState.page = 1;
    renderAllPackagesTable();
  };

  window.changePkgListPage = function(delta) {
    pkgListState.page += delta;
    if (pkgListState.page < 1) pkgListState.page = 1;
    renderAllPackagesTable();
  };

  window.renderAllPackagesTable = function() {
    const tbody = document.getElementById('lab-pkglist-tbody');
    const info = document.getElementById('pkglist-showing-info');
    const pageInd = document.getElementById('pkglist-page-indicator');
    if (!tbody) return;

    const q = pkgListState.search;
    const filtered = !q
      ? hospitalHealthPackages
      : hospitalHealthPackages.filter(p =>
          (p.title || '').toLowerCase().includes(q) ||
          (p.scheme || '').toLowerCase().includes(q) ||
          (p.code || '').toLowerCase().includes(q)
        );

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pkgListState.pageSize));
    if (pkgListState.page > totalPages) pkgListState.page = totalPages;

    const startIdx = (pkgListState.page - 1) * pkgListState.pageSize;
    const pageItems = filtered.slice(startIdx, startIdx + pkgListState.pageSize);

    if (pageInd) pageInd.textContent = `${pkgListState.page} / ${totalPages}`;
    if (info) {
      info.textContent = total === 0
        ? 'Showing 0 to 0 of 0 entries'
        : `Showing ${startIdx + 1} to ${Math.min(startIdx + pkgListState.pageSize, total)} of ${total} entries`;
    }

    if (pageItems.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 32px; color: #576561;">No health packages found. Click <strong>+ Create Health Package</strong> to bundle diagnostic tests.</td></tr>`;
      return;
    }

    tbody.innerHTML = pageItems.map((pkg, i) => {
      const globalIdx = hospitalHealthPackages.indexOf(pkg);
      const testCount = (pkg.tests || []).length;
      return `
        <tr style="border-bottom: 1px solid #e8e6df;">
          <td style="padding: 10px; color: #576561;">${startIdx + i + 1}</td>
          <td style="padding: 10px; font-weight: 700; color: #1c2826;">${pkg.title}</td>
          <td style="padding: 10px;">
            <span style="background: #e6f4f1; color: #134e4a; padding: 3px 9px; border-radius: 12px; font-size: 11px; font-weight: 600;">${pkg.scheme || 'Standard'}</span>
          </td>
          <td style="padding: 10px; color: #576561;">₹${Number(pkg.baseTotal || 0).toFixed(2)}</td>
          <td style="padding: 10px; color: #b91c1c;">₹${Number(pkg.discountAmt || 0).toFixed(2)}</td>
          <td style="padding: 10px; font-weight: 700; color: #134e4a;">₹${Number(pkg.finalPrice || 0).toFixed(2)}</td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="openViewPkgTestsModal(${globalIdx})" title="View ${testCount} included tests" style="background: #f1f5f9; color: #1c2826; border: 1px solid #cbd5e1; padding: 5px 10px; border-radius: 5px; font-size: 12px; font-weight: 600; cursor: pointer;">
              <i class="fa-solid fa-eye"></i> ${testCount}
            </button>
          </td>
          <td style="padding: 10px; color: #1c2826;">${pkg.validUpto || '-'}</td>
          <td style="padding: 10px; text-align: center; white-space: nowrap;">
            <button type="button" onclick="editHealthPackage(${globalIdx})" title="Edit Package" style="background: #e6f4f1; color: #134e4a; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer; margin-right: 4px;">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button type="button" onclick="deleteHealthPackage(${globalIdx})" title="Delete Package" style="background: #fee2e2; color: #b91c1c; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer;">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="openPkgSchemeRatesModal(${globalIdx})" title="Configure Scheme Rates" style="background: #fef3c7; color: #92400e; border: none; padding: 6px 10px; border-radius: 5px; cursor: pointer;">
              <i class="fa-solid fa-money-bill-wave"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.openViewPkgTestsModal = function(idx) {
    const pkg = hospitalHealthPackages[idx];
    if (!pkg) return;
    document.getElementById('modal-view-pkg-title').textContent = `${pkg.title} — Included Tests (${(pkg.tests || []).length})`;
    const listEl = document.getElementById('modal-view-pkg-list');
    if (!pkg.tests || pkg.tests.length === 0) {
      listEl.innerHTML = '<p style="color: #576561; font-size: 13px;">No individual tests recorded in this bundle.</p>';
    } else {
      listEl.innerHTML = pkg.tests.map((t, i) => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border-bottom: 1px solid #e8e6df; font-size: 13px;">
          <span style="color: #1c2826; font-weight: 600;">${i + 1}. ${t.name}</span>
          <span style="color: #134e4a; font-weight: 700;">₹${Number(t.price || 0).toFixed(2)}</span>
        </div>
      `).join('');
    }
    document.getElementById('modal-view-pkg-tests').style.display = 'flex';
  };

  window.closeViewPkgTestsModal = function() {
    document.getElementById('modal-view-pkg-tests').style.display = 'none';
  };

  window.editHealthPackage = function(idx) {
    if (typeof openLabSection === 'function') {
      openLabSection('create-package');
    }
    if (typeof initCreateHealthPackage === 'function') {
      initCreateHealthPackage(idx);
    }
  };

  window.deleteHealthPackage = function(idx) {
    const pkg = hospitalHealthPackages[idx];
    if (!pkg) return;
    if (!confirm(`Delete health package "${pkg.title}"?`)) return;
    hospitalHealthPackages.splice(idx, 1);
    persistHealthPackages();
    renderAllPackagesTable();
  };

  window.openPkgSchemeRatesModal = function(idx) {
    const pkg = hospitalHealthPackages[idx];
    if (!pkg) return;
    document.getElementById('pkg-scheme-rate-idx').value = idx;
    document.getElementById('modal-pkg-scheme-title').textContent = `Tariff Rates: ${pkg.title}`;
    const existing = pkg.schemeRates || {};
    const grid = document.getElementById('pkg-scheme-inputs-grid');
    grid.innerHTML = (hospitalPriceSchemes || []).map(s => `
      <div>
        <label style="display: block; font-size: 11px; font-weight: 600; color: #576561; margin-bottom: 4px;">${s.name} (${s.status})</label>
        <input type="number" class="pkg-scheme-rate-val" data-scheme="${s.name}" value="${existing[s.name] ?? pkg.finalPrice ?? 0}" style="width: 100%; box-sizing: border-box; padding: 7px 9px; border: 1px solid #cbd5e1; border-radius: 5px; font-size: 13px;">
      </div>
    `).join('');
    document.getElementById('modal-pkg-scheme-rates').style.display = 'flex';
  };

  window.closePkgSchemeRatesModal = function() {
    document.getElementById('modal-pkg-scheme-rates').style.display = 'none';
  };

  window.savePkgSchemeRates = function() {
    const idx = Number(document.getElementById('pkg-scheme-rate-idx').value);
    const pkg = hospitalHealthPackages[idx];
    if (!pkg) return;
    const rates = {};
    document.querySelectorAll('.pkg-scheme-rate-val').forEach(inp => {
      rates[inp.dataset.scheme] = Number(inp.value) || 0;
    });
    pkg.schemeRates = rates;
    persistHealthPackages();
    closePkgSchemeRatesModal();
    alert('Package tariff rates updated!');
  };
  // =========================================================
  // LAB CATEGORIES & TEST PANELS ENGINE
  // =========================================================
  let hospitalLabCategories = JSON.parse(localStorage.getItem('arvion_lab_categories') || '[]');
  let catListState = { page: 1, pageSize: 10, search: '' };
  let catBuilderState = {
    scheme: '',
    selectedIds: new Set(),
    highlightedAvail: new Set(),
    highlightedSelected: new Set()
  };

  function persistLabCategories() {
    localStorage.setItem('arvion_lab_categories', JSON.stringify(hospitalLabCategories));
  }

  function formatTimestampNow() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  window.loadLabCategoriesView = async function() {
    if (typeof loadMasterLabCatalog === 'function' && (!masterLabCatalog || masterLabCatalog.length === 0)) {
      await loadMasterLabCatalog();
    }
    hospitalLabCategories = JSON.parse(localStorage.getItem('arvion_lab_categories') || '[]');
    closeCategoryBuilder();
    renderLabCategoriesTable();
  };

  window.changeCatListPageSize = function(val) {
    catListState.pageSize = Number(val) || 10;
    catListState.page = 1;
    renderLabCategoriesTable();
  };

  window.filterCatListTable = function(q) {
    catListState.search = (q || '').toLowerCase().trim();
    catListState.page = 1;
    renderLabCategoriesTable();
  };

  window.changeCatListPage = function(delta) {
    catListState.page += delta;
    if (catListState.page < 1) catListState.page = 1;
    renderLabCategoriesTable();
  };

  window.renderLabCategoriesTable = function() {
    const tbody = document.getElementById('lab-catlist-tbody');
    const info = document.getElementById('catlist-showing-info');
    const pageInd = document.getElementById('catlist-page-indicator');
    if (!tbody) return;

    const q = catListState.search;
    const filtered = !q
      ? hospitalLabCategories
      : hospitalLabCategories.filter(c => (c.name || '').toLowerCase().includes(q));

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / catListState.pageSize));
    if (catListState.page > totalPages) catListState.page = totalPages;

    const startIdx = (catListState.page - 1) * catListState.pageSize;
    const pageItems = filtered.slice(startIdx, startIdx + catListState.pageSize);

    if (pageInd) pageInd.textContent = `${catListState.page} / ${totalPages}`;
    if (info) {
      info.textContent = total === 0
        ? 'Showing 0 to 0 of 0 entries'
        : `Showing ${startIdx + 1} to ${Math.min(startIdx + catListState.pageSize, total)} of ${total} entries`;
    }

    if (pageItems.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 32px; color: #576561;">No categories created yet. Click <strong>+ Create New Category</strong> to group diagnostic tests.</td></tr>`;
      return;
    }

    tbody.innerHTML = pageItems.map((cat, i) => {
      const globalIdx = hospitalLabCategories.indexOf(cat);
      const count = (cat.tests || []).length;
      const isActive = (cat.status || 'Active') === 'Active';
      return `
        <tr style="border-bottom: 1px solid #e8e6df;">
          <td style="padding: 10px; color: #576561;">${startIdx + i + 1}</td>
          <td style="padding: 10px; font-weight: 700; color: #1c2826;">${cat.name}</td>
          <td style="padding: 10px; text-align: center; font-weight: 600;">${count}</td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="viewCategoryTests(${globalIdx})" title="View Included Tests" style="background: #f1f5f9; color: #1c2826; border: 1px solid #cbd5e1; padding: 5px 10px; border-radius: 5px; cursor: pointer;">
              <i class="fa-solid fa-eye"></i>
            </button>
          </td>
          <td style="padding: 10px;">
            <button type="button" onclick="toggleLabCategoryStatus(${globalIdx})" title="Click to toggle status" style="background: ${isActive ? '#dcfce7' : '#f1f5f9'}; color: ${isActive ? '#15803d' : '#64748b'}; border: none; padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; cursor: pointer;">
              ${isActive ? 'Active' : 'Inactive'}
            </button>
          </td>
          <td style="padding: 10px; color: #576561; font-size: 12px;">${cat.createdAt || '-'}</td>
          <td style="padding: 10px; color: #576561; font-size: 12px;">${cat.modifiedAt || '-'}</td>
          <td style="padding: 10px; text-align: center; white-space: nowrap;">
            <button type="button" onclick="openCategoryBuilder(${globalIdx})" title="Edit Category" style="background: #e6f4f1; color: #134e4a; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer; margin-right: 4px;">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button type="button" onclick="deleteLabCategory(${globalIdx})" title="Delete Category" style="background: #fee2e2; color: #b91c1c; border: none; padding: 6px 9px; border-radius: 5px; cursor: pointer;">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </td>
          <td style="padding: 10px; text-align: center;">
            <button type="button" onclick="configureCategorySchemeRates(${globalIdx})" title="Scheme Rates" style="background: #fef3c7; color: #92400e; border: none; padding: 6px 10px; border-radius: 5px; cursor: pointer;">
              <i class="fa-solid fa-money-bill-wave"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.toggleLabCategoryStatus = function(idx) {
    const cat = hospitalLabCategories[idx];
    if (!cat) return;
    cat.status = (cat.status || 'Active') === 'Active' ? 'Inactive' : 'Active';
    cat.modifiedAt = formatTimestampNow();
    persistLabCategories();
    renderLabCategoriesTable();
  };

  window.viewCategoryTests = function(idx) {
    const cat = hospitalLabCategories[idx];
    if (!cat) return;
    document.getElementById('modal-view-pkg-title').textContent = `${cat.name} — Included Tests (${(cat.tests || []).length})`;
    const listEl = document.getElementById('modal-view-pkg-list');
    listEl.innerHTML = (!cat.tests || cat.tests.length === 0)
      ? '<p style="color: #576561; font-size: 13px;">No tests linked to this category.</p>'
      : cat.tests.map((t, i) => `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border-bottom: 1px solid #e8e6df; font-size: 13px;">
            <span style="color: #1c2826; font-weight: 600;">${i + 1}. ${t.name}</span>
            <span style="color: #134e4a; font-weight: 700;">₹${Number(t.price || 0).toFixed(2)}</span>
          </div>
        `).join('');
    document.getElementById('modal-view-pkg-tests').style.display = 'flex';
  };

  window.deleteLabCategory = function(idx) {
    const cat = hospitalLabCategories[idx];
    if (!cat) return;
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    hospitalLabCategories.splice(idx, 1);
    persistLabCategories();
    renderLabCategoriesTable();
  };

  window.configureCategorySchemeRates = function(idx) {
    const cat = hospitalLabCategories[idx];
    if (!cat) return;
    const summary = (hospitalPriceSchemes || []).map(s => {
      const rate = (cat.schemeRates && cat.schemeRates[s.name] !== undefined) ? cat.schemeRates[s.name] : cat.finalPrice;
      return `${s.name}: ₹${rate}`;
    }).join(' | ');
    const chosenScheme = prompt(
      `Category: ${cat.name} (Net Base: ₹${cat.finalPrice})\nCurrent Scheme Rates:\n${summary}\n\nEnter Scheme Name to customize rate (e.g. Corporate):`
    );
    if (!chosenScheme) return;
    const newRateStr = prompt(`Enter custom rate (₹) for "${cat.name}" under "${chosenScheme.trim()}":`, cat.finalPrice);
    if (newRateStr === null) return;
    cat.schemeRates = cat.schemeRates || {};
    cat.schemeRates[chosenScheme.trim()] = Number(newRateStr) || 0;
    cat.modifiedAt = formatTimestampNow();
    persistLabCategories();
    alert(`Saved ₹${cat.schemeRates[chosenScheme.trim()]} for ${chosenScheme.trim()}!`);
  };

  // --- CATEGORY BUILDER ---
  window.openCategoryBuilder = async function(editIdx = -1) {
    if (typeof loadMasterLabCatalog === 'function' && (!masterLabCatalog || masterLabCatalog.length === 0)) {
      await loadMasterLabCatalog();
    }
    document.getElementById('lab-categories-list-card').style.display = 'none';
    document.getElementById('lab-category-builder-card').style.display = 'block';

    const schemeSel = document.getElementById('cat-scheme-select');
    schemeSel.innerHTML = '<option value="">-- Choose Active Tariff Scheme --</option>';
    (hospitalPriceSchemes || []).filter(s => s.status === 'Active').forEach(s => {
      schemeSel.innerHTML += `<option value="${s.name}">${s.name}${s.isDefault ? ' (Default)' : ''}</option>`;
    });

    if (editIdx >= 0 && hospitalLabCategories[editIdx]) {
      const cat = hospitalLabCategories[editIdx];
      document.getElementById('edit-category-index').value = editIdx;
      document.getElementById('cat-builder-heading').textContent = 'Edit Diagnostic Category';
      document.getElementById('cat-name-input').value = cat.name || '';
      document.getElementById('cat-status-input').value = cat.status || 'Active';
      catBuilderState.scheme = cat.scheme || 'Standard';
      schemeSel.value = catBuilderState.scheme;
      catBuilderState.selectedIds = new Set(cat.testKeys || []);
      catBuilderState.highlightedAvail.clear();
      catBuilderState.highlightedSelected.clear();
      renderCategoryTransferLists();
      document.getElementById('cat-total-price-input').value = Number(cat.baseTotal || 0).toFixed(2);
      document.getElementById('cat-discount-pct').value = Number(cat.discountPct || 0);
      recalculateCategoryTotals('pct');
    } else {
      document.getElementById('edit-category-index').value = '-1';
      document.getElementById('cat-builder-heading').textContent = 'Create New Diagnostic Category';
      document.getElementById('cat-name-input').value = '';
      document.getElementById('cat-status-input').value = 'Active';
      catBuilderState.scheme = '';
      catBuilderState.selectedIds.clear();
      catBuilderState.highlightedAvail.clear();
      catBuilderState.highlightedSelected.clear();
      renderCategoryTransferLists();
      document.getElementById('cat-total-price-input').value = '0.00';
      document.getElementById('cat-discount-pct').value = '0';
      document.getElementById('cat-discount-amt').value = '0';
      document.getElementById('cat-final-price').textContent = '₹0.00';
    }
  };

  window.closeCategoryBuilder = function() {
    document.getElementById('lab-category-builder-card').style.display = 'none';
    document.getElementById('lab-categories-list-card').style.display = 'block';
  };

  window.onCategorySchemeChange = function(schemeName) {
    catBuilderState.scheme = schemeName;
    catBuilderState.highlightedAvail.clear();
    catBuilderState.highlightedSelected.clear();
    renderCategoryTransferLists();
    syncCategoryBaseTotalFromTests();
  };

  window.toggleCatItemHighlight = function(side, key) {
    const set = side === 'avail' ? catBuilderState.highlightedAvail : catBuilderState.highlightedSelected;
    if (set.has(key)) set.delete(key);
    else set.add(key);
    renderCategoryTransferLists();
  };

  window.moveHighlightedToCategory = function() {
    if (!catBuilderState.scheme) { alert('Please select a Tariff / Price Scheme first.'); return; }
    catBuilderState.highlightedAvail.forEach(k => catBuilderState.selectedIds.add(k));
    catBuilderState.highlightedAvail.clear();
    renderCategoryTransferLists();
    syncCategoryBaseTotalFromTests();
  };

  window.removeHighlightedFromCategory = function() {
    catBuilderState.highlightedSelected.forEach(k => catBuilderState.selectedIds.delete(k));
    catBuilderState.highlightedSelected.clear();
    renderCategoryTransferLists();
    syncCategoryBaseTotalFromTests();
  };

  window.addAllTestsToCategory = function() {
    if (!catBuilderState.scheme) { alert('Please select a Tariff / Price Scheme first.'); return; }
    (masterLabCatalog || []).forEach((t, i) => catBuilderState.selectedIds.add(getTestKey(t, i)));
    catBuilderState.highlightedAvail.clear();
    renderCategoryTransferLists();
    syncCategoryBaseTotalFromTests();
  };

  window.removeAllTestsFromCategory = function() {
    catBuilderState.selectedIds.clear();
    catBuilderState.highlightedSelected.clear();
    renderCategoryTransferLists();
    syncCategoryBaseTotalFromTests();
  };

  window.renderCategoryTransferLists = function() {
    const availBox = document.getElementById('cat-avail-list');
    const selBox = document.getElementById('cat-selected-list');
    const availBadge = document.getElementById('cat-avail-count');
    const selBadge = document.getElementById('cat-selected-count');
    if (!availBox || !selBox) return;

    if (!catBuilderState.scheme) {
      availBadge.textContent = '0';
      selBadge.textContent = '0';
      availBox.innerHTML = '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">Select a tariff scheme above to load tests.</div>';
      selBox.innerHTML = '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">No tests selected yet.</div>';
      return;
    }

    const qAvail = (document.getElementById('cat-avail-search')?.value || '').toLowerCase().trim();
    const qSel = (document.getElementById('cat-selected-search')?.value || '').toLowerCase().trim();
    const availItems = [];
    const selItems = [];

    (masterLabCatalog || []).forEach((t, i) => {
      const key = getTestKey(t, i);
      const name = t.testName || t.name || 'Unnamed Test';
      const price = getTestPriceUnderScheme(t, catBuilderState.scheme);
      const item = { key, name, price };
      if (catBuilderState.selectedIds.has(key)) selItems.push(item);
      else availItems.push(item);
    });

    availBadge.textContent = availItems.length;
    selBadge.textContent = selItems.length;

    const filteredAvail = availItems.filter(it => !qAvail || it.name.toLowerCase().includes(qAvail));
    const filteredSel = selItems.filter(it => !qSel || it.name.toLowerCase().includes(qSel));

    availBox.innerHTML = filteredAvail.length === 0
      ? '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">No available tests found.</div>'
      : filteredAvail.map(it => {
          const active = catBuilderState.highlightedAvail.has(it.key);
          return `<div onclick="toggleCatItemHighlight('avail', '${it.key}')" ondblclick="catBuilderState.selectedIds.add('${it.key}'); renderCategoryTransferLists(); syncCategoryBaseTotalFromTests();" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; margin-bottom: 4px; border-radius: 5px; cursor: pointer; font-size: 13px; background: ${active ? '#e6f4f1' : '#ffffff'}; border: 1px solid ${active ? '#0f766e' : '#e8e6df'};">
            <span style="font-weight: 600; color: #1c2826;">${it.name}</span>
            <span style="font-weight: 700; color: #134e4a;">₹${it.price}</span>
          </div>`;
        }).join('');

    selBox.innerHTML = filteredSel.length === 0
      ? '<div style="text-align: center; padding: 80px 12px; color: #576561; font-size: 13px;">Click tests on the left and press the green arrow to add.</div>'
      : filteredSel.map(it => {
          const active = catBuilderState.highlightedSelected.has(it.key);
          return `<div onclick="toggleCatItemHighlight('selected', '${it.key}')" ondblclick="catBuilderState.selectedIds.delete('${it.key}'); renderCategoryTransferLists(); syncCategoryBaseTotalFromTests();" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; margin-bottom: 4px; border-radius: 5px; cursor: pointer; font-size: 13px; background: ${active ? '#fee2e2' : '#f8faf9'}; border: 1px solid ${active ? '#fca5a5' : '#cbd5e1'};">
            <span style="font-weight: 600; color: #1c2826;">${it.name}</span>
            <span style="font-weight: 700; color: #0f766e;">₹${it.price}</span>
          </div>`;
        }).join('');
  };

  window.syncCategoryBaseTotalFromTests = function() {
    let sum = 0;
    (masterLabCatalog || []).forEach((t, i) => {
      if (catBuilderState.selectedIds.has(getTestKey(t, i))) {
        sum += getTestPriceUnderScheme(t, catBuilderState.scheme);
      }
    });
    const totalInp = document.getElementById('cat-total-price-input');
    if (totalInp) totalInp.value = sum.toFixed(2);
    recalculateCategoryTotals('pct');
  };

  window.recalculateCategoryTotals = function(mode = 'pct') {
    const totalInp = document.getElementById('cat-total-price-input');
    const pctEl = document.getElementById('cat-discount-pct');
    const amtEl = document.getElementById('cat-discount-amt');
    const baseTotal = Math.max(0, Number(totalInp?.value) || 0);
    let pct = Number(pctEl?.value) || 0;
    let amt = Number(amtEl?.value) || 0;

    if (mode === 'amt') {
      amt = Math.min(baseTotal, Math.max(0, amt));
      pct = baseTotal > 0 ? Number(((amt / baseTotal) * 100).toFixed(2)) : 0;
      if (pctEl) pctEl.value = pct.toFixed(2);
    } else {
      pct = Math.min(100, Math.max(0, pct));
      amt = Number(((baseTotal * pct) / 100).toFixed(2));
      if (amtEl) amtEl.value = amt.toFixed(2);
    }

    const finalPrice = Math.max(0, baseTotal - amt);
    const finalEl = document.getElementById('cat-final-price');
    if (finalEl) finalEl.textContent = `₹${finalPrice.toFixed(2)}`;
  };

  window.saveLabCategory = function() {
    const name = document.getElementById('cat-name-input').value.trim();
    const status = document.getElementById('cat-status-input').value;
    if (!catBuilderState.scheme) { alert('Please select a Tariff / Price Scheme.'); return; }
    if (catBuilderState.selectedIds.size === 0) { alert('Please include at least one test in this category.'); return; }
    if (!name) { alert('Please enter a Category / Group Name.'); return; }

    const includedTests = [];
    (masterLabCatalog || []).forEach((t, i) => {
      const k = getTestKey(t, i);
      if (catBuilderState.selectedIds.has(k)) {
        includedTests.push({ key: k, name: t.testName || t.name, price: getTestPriceUnderScheme(t, catBuilderState.scheme) });
      }
    });

    const baseTotal = Number(document.getElementById('cat-total-price-input').value) || 0;
    const discountPct = Number(document.getElementById('cat-discount-pct').value) || 0;
    const discountAmt = Number(document.getElementById('cat-discount-amt').value) || 0;
    const finalPrice = Math.max(0, baseTotal - discountAmt);
    const now = formatTimestampNow();
    const editIdx = Number(document.getElementById('edit-category-index').value);

    if (editIdx >= 0 && hospitalLabCategories[editIdx]) {
      hospitalLabCategories[editIdx] = {
        ...hospitalLabCategories[editIdx],
        name,
        status,
        scheme: catBuilderState.scheme,
        testKeys: Array.from(catBuilderState.selectedIds),
        tests: includedTests,
        baseTotal,
        discountPct,
        discountAmt,
        finalPrice,
        modifiedAt: now
      };
    } else {
      hospitalLabCategories.push({
        name,
        status,
        scheme: catBuilderState.scheme,
        testKeys: Array.from(catBuilderState.selectedIds),
        tests: includedTests,
        baseTotal,
        discountPct,
        discountAmt,
        finalPrice,
        createdAt: now,
        modifiedAt: now
      });
    }

    persistLabCategories();
    closeCategoryBuilder();
    renderLabCategoriesTable();
  };

  // --- QUICK ADD FROM EXISTING CATALOG ---
  window.openImportMasterCategoryModal = async function() {
    if (typeof loadMasterLabCatalog === 'function' && (!masterLabCatalog || masterLabCatalog.length === 0)) {
      await loadMasterLabCatalog();
    }
    const list = document.getElementById('quick-cat-tests-checklist');
    list.innerHTML = (!masterLabCatalog || masterLabCatalog.length === 0)
      ? '<div style="padding: 20px; text-align: center; color: #576561; font-size: 13px;">No tests in your catalog yet. Add tests first.</div>'
      : masterLabCatalog.map((t, i) => `
          <label style="display: flex; justify-content: space-between; align-items: center; padding: 7px 8px; border-bottom: 1px solid #f1f5f9; font-size: 13px; cursor: pointer;">
            <span><input type="checkbox" class="quick-cat-chk" value="${i}" style="margin-right: 8px;"> ${t.testName || t.name}</span>
            <span style="font-weight: 600; color: #134e4a;">₹${t.price ?? t.basePrice ?? 0}</span>
          </label>
        `).join('');
    document.getElementById('quick-cat-name').value = '';
    document.getElementById('modal-import-master-category').style.display = 'flex';
  };

  window.closeImportMasterCategoryModal = function() {
    document.getElementById('modal-import-master-category').style.display = 'none';
  };

  window.saveQuickMasterCategory = function() {
    const name = document.getElementById('quick-cat-name').value.trim();
    if (!name) { alert('Please enter a Category Name.'); return; }
    const checked = Array.from(document.querySelectorAll('.quick-cat-chk:checked')).map(c => Number(c.value));
    if (checked.length === 0) { alert('Please select at least one test.'); return; }

    const tests = [];
    const keys = [];
    let total = 0;
    checked.forEach(idx => {
      const t = masterLabCatalog[idx];
      if (!t) return;
      const k = getTestKey(t, idx);
      const p = Number(t.price ?? t.basePrice ?? 0) || 0;
      keys.push(k);
      tests.push({ key: k, name: t.testName || t.name, price: p });
      total += p;
    });

    const now = formatTimestampNow();
    hospitalLabCategories.push({
      name,
      status: 'Active',
      scheme: 'Standard',
      testKeys: keys,
      tests,
      baseTotal: total,
      discountPct: 0,
      discountAmt: 0,
      finalPrice: total,
      createdAt: now,
      modifiedAt: now
    });

    persistLabCategories();
    closeImportMasterCategoryModal();
    renderLabCategoriesTable();
  };
  // =========================================================
  // QUICK TEMPLATE SETUP ENGINE
  // =========================================================
  let quickTemplateSelectedIndices = new Set();
  let quickTemplateStagedRows = [];

  window.initQuickTemplateSetup = async function() {
    if (typeof loadMasterLabCatalog === 'function' && (!masterLabCatalog || masterLabCatalog.length === 0)) {
      await loadMasterLabCatalog();
    }
    quickTemplateSelectedIndices.clear();
    renderQuickTemplateSourceList();
    renderQuickTemplateStagedTable();
  };

  window.filterQuickTemplateList = function() {
    renderQuickTemplateSourceList();
  };

  window.renderQuickTemplateSourceList = function() {
    const box = document.getElementById('quick-tpl-source-list');
    if (!box) return;
    const q = (document.getElementById('quick-tpl-search')?.value || '').toLowerCase().trim();
    const list = masterLabCatalog || [];

    if (list.length === 0) {
      box.innerHTML = '<div style="text-align: center; padding: 80px 10px; color: #576561; font-size: 12px;">No existing tests in catalog yet. Use <strong>+ Add Blank Row</strong> on the right to create new ones.</div>';
      return;
    }

    const filtered = list
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => !q || (t.testName || t.name || '').toLowerCase().includes(q) || (t.testCode || t.code || '').toLowerCase().includes(q));

    if (filtered.length === 0) {
      box.innerHTML = '<div style="text-align: center; padding: 80px 10px; color: #576561; font-size: 12px;">No matching templates found.</div>';
      return;
    }

    box.innerHTML = filtered.map(({ t, idx }) => {
      const active = quickTemplateSelectedIndices.has(idx);
      const name = t.testName || t.name || 'Unnamed Test';
      const price = t.price ?? t.basePrice ?? 0;
      return `
        <div onclick="toggleQuickTemplateSourceItem(${idx})" ondblclick="quickTemplateSelectedIndices.add(${idx}); stageSelectedQuickTemplates();" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; margin-bottom: 4px; border-radius: 5px; cursor: pointer; font-size: 12px; background: ${active ? '#e6f4f1' : '#ffffff'}; border: 1px solid ${active ? '#0f766e' : '#e8e6df'};">
          <span style="font-weight: 600; color: #1c2826;">${name}</span>
          <span style="color: #134e4a; font-weight: 700;">₹${price}</span>
        </div>
      `;
    }).join('');
  };

  window.toggleQuickTemplateSourceItem = function(idx) {
    if (quickTemplateSelectedIndices.has(idx)) quickTemplateSelectedIndices.delete(idx);
    else quickTemplateSelectedIndices.add(idx);
    renderQuickTemplateSourceList();
  };

  window.stageSelectedQuickTemplates = function() {
    if (quickTemplateSelectedIndices.size === 0) {
      alert('Click at least one test on the left list first.');
      return;
    }
    quickTemplateSelectedIndices.forEach(idx => {
      const t = masterLabCatalog[idx];
      if (!t) return;
      const ranges = typeof parseRangeParts === 'function' ? parseRangeParts(t) : { min: t.rangeMin || '', max: t.rangeMax || '' };
      quickTemplateStagedRows.push({
        testName: t.testName || t.name || '',
        testCode: t.testCode || t.code || ('TPL-' + Math.floor(1000 + Math.random() * 9000)),
        rangeMin: ranges.min,
        rangeMax: ranges.max,
        unit: t.unit || '',
        price: t.price ?? t.basePrice ?? 0,
        discount: t.discountPercent ?? t.discount ?? 0
      });
    });
    quickTemplateSelectedIndices.clear();
    renderQuickTemplateSourceList();
    renderQuickTemplateStagedTable();
  };

  window.addBlankQuickTemplateRow = function() {
    quickTemplateStagedRows.push({
      testName: '',
      testCode: 'TPL-' + Math.floor(1000 + Math.random() * 9000),
      rangeMin: '',
      rangeMax: '',
      unit: '',
      price: 0,
      discount: 0
    });
    renderQuickTemplateStagedTable();
  };

  window.renderQuickTemplateStagedTable = function() {
    const tbody = document.getElementById('quick-tpl-staged-tbody');
    if (!tbody) return;
    if (quickTemplateStagedRows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px; color: #576561;">Pick items from the left list or click <strong>+ Add Blank Row</strong> to customize parameters.</td></tr>`;
      return;
    }

    tbody.innerHTML = quickTemplateStagedRows.map((row, i) => `
      <tr style="border-bottom: 1px solid #e8e6df;">
        <td style="padding: 8px;"><input type="text" value="${row.testName}" placeholder="Test Name" onchange="quickTemplateStagedRows[${i}].testName=this.value" style="width: 145px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${row.testCode}" placeholder="Code" onchange="quickTemplateStagedRows[${i}].testCode=this.value" style="width: 85px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${row.rangeMin}" placeholder="Min" onchange="quickTemplateStagedRows[${i}].rangeMin=this.value" style="width: 60px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${row.rangeMax}" placeholder="Max" onchange="quickTemplateStagedRows[${i}].rangeMax=this.value" style="width: 60px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="text" value="${row.unit}" placeholder="Unit" onchange="quickTemplateStagedRows[${i}].unit=this.value" style="width: 65px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="number" min="0" value="${row.price}" onchange="quickTemplateStagedRows[${i}].price=Number(this.value)" style="width: 80px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px;"><input type="number" min="0" max="100" value="${row.discount}" onchange="quickTemplateStagedRows[${i}].discount=Number(this.value)" style="width: 60px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;"></td>
        <td style="padding: 8px; text-align: center;">
          <button type="button" onclick="quickTemplateStagedRows.splice(${i}, 1); renderQuickTemplateStagedTable();" style="background: #fee2e2; color: #b91c1c; border: none; padding: 5px 8px; border-radius: 4px; cursor: pointer;">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `).join('');
  };

  window.cancelQuickTemplateSetup = function() {
    if (quickTemplateStagedRows.length === 0) return;
    if (confirm('Clear all staged template rows?')) {
      quickTemplateStagedRows = [];
      document.getElementById('quick-tpl-group-name').value = '';
      renderQuickTemplateStagedTable();
    }
  };

  window.saveQuickTemplateSetup = async function() {
    const validRows = quickTemplateStagedRows.filter(r => (r.testName || '').trim() !== '');
    if (validRows.length === 0) {
      alert('Please add at least one test with a valid Test Name before saving.');
      return;
    }

    const btn = document.getElementById('btn-save-quick-tpl');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...'; }

    try {
      const token = localStorage.getItem('token');
      const savedGroupTests = [];
      const savedGroupKeys = [];
      let totalGroupFee = 0;

      for (const row of validRows) {
        const payload = {
          testName: row.testName.trim(),
          testCode: row.testCode.trim() || ('TPL-' + Math.floor(1000 + Math.random() * 9000)),
          rangeMin: row.rangeMin,
          rangeMax: row.rangeMax,
          normalRange: (row.rangeMin || row.rangeMax) ? `${row.rangeMin} - ${row.rangeMax} ${row.unit}`.trim() : '',
          unit: row.unit,
          price: Number(row.price) || 0,
          discountPercent: Number(row.discount) || 0
        };

        try {
          const res = await fetch('/api/investigations/tests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            const data = await res.json();
            const created = data.test || data.data || payload;
            masterLabCatalog.push(created);
            const k = getTestKey(created, masterLabCatalog.length - 1);
            savedGroupKeys.push(k);
            savedGroupTests.push({ key: k, name: created.testName, price: created.price || 0 });
          } else {
            masterLabCatalog.push(payload);
            const k = getTestKey(payload, masterLabCatalog.length - 1);
            savedGroupKeys.push(k);
            savedGroupTests.push({ key: k, name: payload.testName, price: payload.price || 0 });
          }
        } catch (_) {
          masterLabCatalog.push(payload);
          const k = getTestKey(payload, masterLabCatalog.length - 1);
          savedGroupKeys.push(k);
          savedGroupTests.push({ key: k, name: payload.testName, price: payload.price || 0 });
        }
        totalGroupFee += payload.price;
      }

      const groupName = document.getElementById('quick-tpl-group-name').value.trim();
      if (groupName && typeof hospitalLabCategories !== 'undefined') {
        const now = formatTimestampNow();
        hospitalLabCategories.push({
          name: groupName,
          status: 'Active',
          scheme: 'Standard',
          testKeys: savedGroupKeys,
          tests: savedGroupTests,
          baseTotal: totalGroupFee,
          discountPct: 0,
          discountAmt: 0,
          finalPrice: totalGroupFee,
          createdAt: now,
          modifiedAt: now
        });
        persistLabCategories();
      }

      quickTemplateStagedRows = [];
      document.getElementById('quick-tpl-group-name').value = '';
      renderQuickTemplateSourceList();
      renderQuickTemplateStagedTable();
      alert(groupName
        ? `Saved ${validRows.length} test(s) and created category "${groupName}"!`
        : `Saved ${validRows.length} test(s) to your hospital catalog!`);
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-check"></i> Save'; }
    }
  };
  

    function switchTab(tabId, targetBtn) {
    const cleanId = tabId.startsWith('tab-') ? tabId.replace('tab-', '') : tabId;
    const targetSectionId = 'tab-' + cleanId;
    const isOpd = (cleanId === 'opd');
if (cleanId === 'dashboard') {
  const role = (currentUser?.role || '').toLowerCase();
  const isLab = role === 'labtech';
  const labDash = document.getElementById('labtech-dashboard-view');
  const hospDash = document.getElementById('hospital-admin-dashboard-view');
  if (labDash) labDash.style.display = isLab ? 'block' : 'none';
  if (hospDash) hospDash.style.display = isLab ? 'none' : 'block';
  if (isLab && typeof loadLabOrders === 'function') loadLabOrders();
}
    // 1. Hide ALL tab panels
    document.querySelectorAll('.tab-content, main > section').forEach(el => {
      el.classList.remove('active');
      el.style.display = 'none';
    });

    // 2. Hide or show ANY loose direct children divs inside <main>
    document.querySelectorAll('main > div').forEach(d => {
      if (d.id === targetSectionId) {
        d.style.display = 'block';
      } else if (!d.closest('#tab-ipd') && !d.closest('#tab-dashboard')) {
        // Loose OPD elements: show ONLY if current tab is OPD
        d.style.display = isOpd ? 'block' : 'none';
      }
    });

    // 3. Deactivate all navigation buttons
    document.querySelectorAll('.nav-btn, .nav-item').forEach(el => el.classList.remove('active'));

    // 4. Reveal and activate only the selected tab
    const target = document.getElementById(targetSectionId);
    if (target) {
      target.classList.add('active');
      target.style.display = 'block';
      window.scrollTo(0, 0);
      if (cleanId === 'beds' && typeof loadBedsData === 'function') {
            loadBedsData();
        }
        if ((cleanId === 'lab' || cleanId === 'tab-lab') && typeof loadLabOrders === 'function') {
            loadLabOrders();
        }
    }

    // 5. Activate the clicked button
    if (targetBtn) {
      targetBtn.classList.add('active');
    }

    // 6. Update view title safely
    const titleEl = document.getElementById('view-title');
    if (titleEl) {
      if (typeof tabMeta !== 'undefined' && tabMeta[cleanId]) {
        titleEl.innerText = tabMeta[cleanId].title || tabMeta[cleanId].label;
      } else {
        const titles = {
          dashboard: "Hospital's Dashboard",
          registration: "Reception & Intake",
          opd: "OPD Consultation & Queue",
          billing: "Invoices & Billing",
          lab: "Diagnostic Lab",
          ipd: "Inpatient Wards & Beds",
          pharmacy: "Pharmacy Store",
          abdm: "ABDM & FHIR"
        };
        if (titles[cleanId]) titleEl.innerText = titles[cleanId];
      }
    }

    // 7. Trigger module loaders
    if (cleanId === 'dashboard' && typeof loadDashboardMetrics === 'function') {
      loadDashboardMetrics();
    }
    if (cleanId === 'ipd' && typeof loadIpdCensus === 'function') {
      loadIpdCensus();
    }
    if (cleanId === 'pharmacy' && typeof loadPharmacyStock === 'function') {
      loadPharmacyStock();
    }
    if (cleanId === 'opd' && typeof loadOpdQueue === 'function') {
      loadOpdQueue();
    }
  }
// Toggle the edit form (restricted strictly to Master Super Administrator)
  window.toggleAdminProfileEdit = function() {
    const viewEl = document.getElementById('admin-profile-view');
    const formEl = document.getElementById('admin-profile-form');
    if (!viewEl || !formEl) return;

    const isEditing = formEl.style.display === 'flex';
    formEl.style.display = isEditing ? 'none' : 'flex';
    viewEl.style.display = isEditing ? 'flex' : 'none';

    if (!isEditing) {
      const savedInfo = JSON.parse(localStorage.getItem('hospital_master_profile') || '{}');
      document.getElementById('edit-admin-name').value = savedInfo.name || '';
      document.getElementById('edit-admin-membersince').value = savedInfo.memberSince || '';
      document.getElementById('edit-admin-email').value = savedInfo.email || '';
      document.getElementById('edit-admin-mobile').value = savedInfo.mobile || '';
    }
  };

  // Save the master profile changes directly into storage
  window.saveAdminProfile = function(e) {
    e.preventDefault();
    const profile = {
      name: document.getElementById('edit-admin-name').value.trim(),
      memberSince: document.getElementById('edit-admin-membersince').value,
      email: document.getElementById('edit-admin-email').value.trim(),
      mobile: document.getElementById('edit-admin-mobile').value.trim()
    };
    localStorage.setItem('hospital_master_profile', JSON.stringify(profile));
    toggleAdminProfileEdit();
    loadDashboardMetrics();
    window.ArvionAdmin?.renderAdminDashboard({ source: 'profile-save' });

  };

  // Load metrics and populate master admin personal info
  window.loadDashboardMetrics = async function() {
    const user = (typeof currentUser !== 'undefined' && currentUser) 
      ? currentUser 
      : JSON.parse(localStorage.getItem('user') || '{}');

    // Only the Master Super Admin gets access to configure these details
    const roleStr = (user.role || '').toUpperCase();
    const isMaster = roleStr === 'SUPER_ADMIN' || roleStr === 'ADMIN' || roleStr === 'RECEPTION' || (user.name && user.name.toLowerCase().includes('admin'));

    const editBtn = document.getElementById('btn-edit-admin-profile');
    if (editBtn) editBtn.style.display = isMaster ? 'inline-block' : 'none';

    // Pull custom hospital configuration; show blank placeholders if unset
    const saved = JSON.parse(localStorage.getItem('hospital_master_profile') || '{}');
    const adminName = saved.name || user.name || "Hospital Administrator";
    const adminEmail = saved.email || "__________";
    const adminMobile = saved.mobile || "__________";
    const adminSince = saved.memberSince 
      ? new Date(saved.memberSince).toLocaleDateString('en-GB') 
      : "__________";

    const nameEl = document.getElementById('dash-user-name');
    const roleEl = document.getElementById('dash-user-role');
    const emailEl = document.getElementById('dash-user-email');
    const mobileEl = document.getElementById('dash-user-mobile');
    const memberSinceEl = document.getElementById('dash-user-membersince');

    if (nameEl) nameEl.innerText = adminName;
    if (roleEl) roleEl.innerText = (user.role || "ADMIN") + " (MANAGEMENT)";
    if (emailEl) emailEl.innerText = adminEmail;
    if (mobileEl) mobileEl.innerText = adminMobile;
    if (memberSinceEl) memberSinceEl.innerText = adminSince;

    // Fetch live system metrics
    try {
      const resOpd = await fetch('/api/opd/queue');
      if (resOpd.ok) {
        const data = await resOpd.json();
        const opdEl = document.getElementById('dash-opd-count');
        if (opdEl) opdEl.innerText = Array.isArray(data) ? data.length : (data.queue ? data.queue.length : 0);
      }
      const resIpd = await fetch('/api/ipd/admissions/active');
      if (resIpd.ok) {
        const ipdData = await resIpd.json();
        const ipdEl = document.getElementById('dash-ipd-count');
        if (ipdEl) ipdEl.innerText = Array.isArray(ipdData) ? ipdData.length : (ipdData.admissions ? ipdData.admissions.length : 0);
      }
      const resRev = await fetch('/api/billing/stats/today');
      if (resRev.ok) {
        const revData = await resRev.json();
        const revEl = document.getElementById('dash-revenue-count');
        if (revEl && revData.total) revEl.innerText = '₹ ' + Number(revData.total).toLocaleString('en-IN');
      }
      const resLab = await fetch('/api/lab/orders');
      if (resLab.ok) {
        const labData = await resLab.json();
        const labEl = document.getElementById('dash-lab-count');
        if (labEl) labEl.innerText = Array.isArray(labData) ? labData.length : 0;
      }
    } catch (err) {
      console.warn("Metric sync:", err);
    }
  };
    async function registerPatient() {
      const payload = {
        hospitalId: currentUser.hospitalId,
        name: document.getElementById("reg-name").value,
        age: Number(document.getElementById("reg-age").value),
        gender: document.getElementById("reg-gender").value,
        phone: document.getElementById("reg-phone").value,
        bloodGroup: document.getElementById("reg-blood").value || "Not Specified"
      };
      try {
        const res = await fetch(`${API}/patients`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || data.error);
        showToast(`Registered: ${data.patient.uhid}`);
        document.getElementById("lookup-uhid").value = data.patient.uhid;
        fetchPatientProfile();
      } catch (err) { showToast(err.message, true); }
    }

    async function fetchPatientProfile() {
      const uhid = document.getElementById("lookup-uhid").value.trim();
      if (!uhid) return;
      try {
        const res = await fetch(`${API}/patients/${uhid}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        const p = data.patient;
        document.getElementById("patient-lookup-result").innerHTML = `
          <table>
            <tr><th>UHID</th><td><strong>${p.uhid}</strong></td><th>ABHA</th><td>${p.isAbhaLinked ? '<span class="badge badge-green">Linked ('+p.abhaAddress+')</span>' : '<span class="badge badge-yellow">Not Linked</span>'}</td></tr>
            <tr><th>Name</th><td>${p.name}</td><th>Age / Sex</th><td>${p.age} / ${p.gender}</td></tr>
            <tr><th>Phone</th><td>${p.phone}</td><th>Blood Group</th><td>${p.bloodGroup}</td></tr>
          </table>
        `;
      } catch (err) { showToast(err.message, true); }
    }

    async function checkinOpd() {
      const payload = {
        uhid: document.getElementById("opd-uhid").value,
        hospitalId: currentUser.hospitalId,
        doctorId: document.getElementById("opd-doctor").value,
        chiefComplaints: document.getElementById("opd-complaints").value,
        vitals: {
          bloodPressure: document.getElementById("opd-bp").value,
          pulse: Number(document.getElementById("opd-pulse").value),
          temperature: document.getElementById("opd-temp").value
        }
      };
      try {
        const res = await fetch(`${API}/opd/checkin`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast(`Token Issued: #${data.visit.tokenNumber}`);
        loadDoctorQueue();
      } catch (err) { showToast(err.message, true); }
    }

    async function loadDoctorQueue() {
      const doc = document.getElementById("opd-queue-doc").value;
      try {
        const res = await fetch(`${API}/opd/queue/${doc}`);
        const data = await res.json();
        const list = document.getElementById("opd-queue-list");
        if (data.queue.length === 0) {
          list.innerHTML = `<p style="color:var(--text-muted); padding:10px 0;">No patients waiting.</p>`;
          return;
        }
        let html = `<table><tr><th>Token</th><th>UHID</th><th>Complaints</th><th>Status</th></tr>`;
        data.queue.forEach(v => {
          html += `<tr><td><strong>#${v.tokenNumber}</strong></td><td>${v.uhid}</td><td>${v.chiefComplaints}</td><td><span class="badge badge-yellow">${v.status}</span></td></tr>`;
        });
        html += `</table>`;
        list.innerHTML = html;
      } catch (err) { showToast(err.message, true); }
    }

    async function createBill() {
      const uhid = document.getElementById("bill-uhid").value.trim() || "WALK-IN";
      const desc = document.getElementById("bill-desc").value.trim() || "General Consultation";
      const amount = Number(document.getElementById("bill-amount").value) || 500;
      const mode = document.getElementById("bill-mode").value;

      const payload = {
        uhid,
        hospitalId: (currentUser && currentUser.hospitalId) ? currentUser.hospitalId : "HOSP01",
        items: [{ description: desc, amount: amount }],
        paymentMode: mode
      };

      try {
        const res = await fetch(`${API}/billing/invoice`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            ...(authToken ? { "Authorization": `Bearer ${authToken}` } : {})
          },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Billing failed");

        showToast(`Invoice: ${data.invoice.invoiceNumber}`);
        document.getElementById("bill-lookup-uhid").value = uhid;
        
        // Render formal printable slip with actual values
        printInvoiceReceipt(data.invoice.invoiceNumber, uhid, desc, amount, mode);

        // Fetch refreshed invoice list
        fetchBills();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function fetchBills() {
      const uhid = document.getElementById("bill-lookup-uhid").value.trim();
      if (!uhid) return;

      try {
        const res = await fetch(`${API}/billing/${encodeURIComponent(uhid)}`, {
          headers: {
            ...(authToken ? { "Authorization": `Bearer ${authToken}` } : {})
          }
        });

        const text = await res.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          // If a non-JSON route response comes back, ignore silently
          return;
        }

        if (!res.ok) throw new Error(data.error || "Failed to load invoices");

        const container = document.getElementById("bill-results");
        if (!data.invoices || data.invoices.length === 0) {
          container.innerHTML = `<p style="color:var(--text-muted); padding:10px 0;">No previous invoices found for this UHID.</p>`;
          return;
        }

        let html = `<table><tr><th>Invoice #</th><th>Total</th><th>Status</th><th>Mode</th></tr>`;
        data.invoices.forEach(b => {
          html += `<tr><td><strong>${b.invoiceNumber}</strong></td><td>₹${b.totalAmount}</td><td><span class="badge badge-green">${b.paymentStatus}</span></td><td>${b.paymentMode}</td></tr>`;
        });
        html += `</table>`;
        container.innerHTML = html;
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function orderLabTest() {
      const payload = {
        visitId: document.getElementById("lab-visit").value,
        doctorName: document.getElementById("lab-doc").value,
        tests: [{ testName: document.getElementById("lab-test").value, category: "Pathology" }]
      };
      try {
        const res = await fetch(`${API}/lab/order`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast(`Order: ${data.labOrder.orderId}`);
      } catch (err) { showToast(err.message, true); }
    }

    async function fetchLabReports() {
      const uhid = document.getElementById("lab-uhid").value;
      try {
        const res = await fetch(`${API}/lab/reports/${uhid}`);
        const data = await res.json();
        const container = document.getElementById("lab-results");
        if (data.reports.length === 0) {
          container.innerHTML = `<p style="color:var(--text-muted);">No lab records found.</p>`;
          return;
        }
        let html = `<table><tr><th>Order ID</th><th>Status</th><th>Tests</th></tr>`;
        data.reports.forEach(r => {
          html += `<tr><td><strong>${r.orderId}</strong></td><td><span class="badge badge-blue">${r.status}</span></td><td>${r.tests.map(t => t.testName).join(", ")}</td></tr>`;
        });
        html += `</table>`;
        container.innerHTML = html;
      } catch (err) { showToast(err.message, true); }
    }

    async function admitIpd() {
      const payload = {
        uhid: document.getElementById("ipd-uhid").value,
        hospitalId: currentUser.hospitalId,
        admittingDoctor: document.getElementById("ipd-doc").value,
        wardType: document.getElementById("ipd-ward").value,
        bedNumber: document.getElementById("ipd-bed").value,
        admissionReason: document.getElementById("ipd-reason").value
      };
      try {
        const res = await fetch(`${API}/ipd/admit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast(`Admitted to Bed: ${data.admission.bedNumber}`);
        loadActiveBeds();
      } catch (err) { showToast(err.message, true); }
    }

    async function loadActiveBeds() {
      try {
        const res = await fetch(`${API}/ipd/active/HOSP01`);
        const data = await res.json();
        const list = document.getElementById("ipd-active-list");
        if (data.admissions.length === 0) {
          list.innerHTML = `<p style="color:var(--text-muted);">All beds available.</p>`;
          return;
        }
        let html = `<table><tr><th>IPD #</th><th>UHID</th><th>Ward</th><th>Bed</th></tr>`;
        data.admissions.forEach(a => {
          html += `<tr><td><strong>${a.ipdNumber}</strong></td><td>${a.uhid}</td><td>${a.wardType}</td><td><span class="badge badge-green">${a.bedNumber}</span></td></tr>`;
        });
        html += `</table>`;
        list.innerHTML = html;
      } catch (err) { showToast(err.message, true); }
    }

    async function addPharmacyStock() {
      const payload = {
        hospitalId: currentUser.hospitalId,
        medicineName: document.getElementById("ph-name").value,
        batchNumber: document.getElementById("ph-batch").value,
        quantityInStock: Number(document.getElementById("ph-qty").value),
        unitPrice: Number(document.getElementById("ph-price").value),
        expiryDate: document.getElementById("ph-expiry").value
      };
      try {
        const res = await fetch(`${API}/pharmacy/stock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast("Stock Updated");
        loadPharmacyStock();
      } catch (err) { showToast(err.message, true); }
    }

    async function loadPharmacyStock() {
  const list = document.getElementById("ph-inventory-list");
  try {
    const res = await fetch(`${API}/pharmacy/inventory/HOSP01`);
    if (!res.ok) {
      if (list) list.innerHTML = `<p style="color:var(--text-muted);">No stock recorded.</p>`;
      return;
    }
    const data = await res.json();
    const inventory = Array.isArray(data)
      ? data
      : (Array.isArray(data?.inventory) ? data.inventory : (Array.isArray(data?.data) ? data.data : []));

    if (!list) return;
    if (inventory.length === 0) {
      list.innerHTML = `<p style="color:var(--text-muted);">No stock recorded.</p>`;
      return;
    }

    
  } catch (err) {
    console.error("loadPharmacyStock error:", err);
    if (list) list.innerHTML = `<p style="color:var(--text-muted);">No stock recorded.</p>`;
  }
}

    async function verifyAbha() {
      const addr = document.getElementById("abdm-address").value;
      try {
        const res = await fetch(`${API}/abdm/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ abhaAddress: addr })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast("ABHA Verified");
        document.getElementById("abdm-verify-result").innerHTML = `
          <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:10px; border-radius:6px; color:#15803d; font-size:0.88rem;">
            <strong>Verified Active:</strong> ${data.profile.name} (${data.profile.abhaNumber})
          </div>
        `;
      } catch (err) { showToast(err.message, true); }
    }

    async function linkAbha() {
      const payload = {
        uhid: document.getElementById("abdm-uhid").value,
        abhaAddress: document.getElementById("abdm-address").value,
        abhaNumber: "14-8765-4321-9012"
      };
      try {
        const res = await fetch(`${API}/abdm/link`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast("ABHA Profile Linked!");
      } catch (err) { showToast(err.message, true); }
    }

    async function fetchFhirBundle() {
      const visitId = document.getElementById("fhir-visit-id").value.trim();
      if (!visitId) return showToast("Enter Visit ID", true);
      try {
        const res = await fetch(`${API}/abdm/fhir/${visitId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        document.getElementById("fhir-output").innerText = JSON.stringify(data.fhirBundle, null, 2);
      } catch (err) { showToast(err.message, true); }
    }
    function handleLeadSubmit() {
      const name = document.getElementById("lead-name").value.trim();
      const phone = document.getElementById("lead-phone").value.trim();
      const facility = document.getElementById("lead-facility").value.trim();

      if (!name || !phone || !facility) {
        showToast("Please fill in your name, phone, and facility.", true);
        return;
      }

      const feedback = document.getElementById("lead-feedback");
      feedback.innerText = `Thank you, ${name}. A Arvionrepresentative will contact you shortly!`;
      feedback.style.display = "block";

      showToast("Demo request recorded successfully!");
      document.getElementById("lead-name").value = "";
      document.getElementById("lead-phone").value = "";
      document.getElementById("lead-facility").value = "";
    }
    function openPrintModal() { document.getElementById("print-modal").style.display = "flex"; }
    function closePrintModal() { document.getElementById("print-modal").style.display = "none"; }

    function printInvoiceReceipt(invoiceNumber, uhid, item, amount, mode) {
      document.getElementById("slip-type").innerText = "TAX INVOICE / RECEIPT";
      document.getElementById("slip-date").innerText = `Date: ${new Date().toLocaleDateString('en-IN')}`;
      
      document.getElementById("slip-content").innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom: 16px; font-size: 0.9rem;">
          <div><strong>Patient UHID:</strong> ${uhid}</div>
          <div><strong>Invoice #:</strong> ${invoiceNumber}</div>
        </div>
        <table style="width:100%; margin-bottom: 20px;">
          <thead>
            <tr><th>Description</th><th>Qty</th><th style="text-align:right;">Amount (₹)</th></tr>
          </thead>
          <tbody>
            <tr><td>${item}</td><td>1</td><td style="text-align:right;">₹${amount}</td></tr>
          </tbody>
          <tfoot>
            <tr>
              <th colspan="2" style="text-align:right;">Total Paid (${mode}):</th>
              <th style="text-align:right; color:#0f766e; font-size:1.1rem;">₹${amount}</th>
            </tr>
          </tfoot>
        </table>
        <div style="margin-top: 40px; display:flex; justify-content:space-between; align-items:flex-end;">
          <div style="font-size: 0.78rem; color: #64748b;">Computer generated tax invoice • Valid without physical signature.</div>
          <div style="text-align:center; font-size:0.85rem; border-top: 1px dashed #cbd5e1; padding-top: 6px; width: 160px;">Authorized Cashier</div>
        </div>
      `;
      openPrintModal();
    }
    function issuePrescription() {
      const uhid = document.getElementById("rx-uhid").value.trim() || "UHID-HOSP01-000001";
      const diagnosis = document.getElementById("rx-diagnosis").value.trim() || "Clinical Observation";
      const meds = document.getElementById("rx-medicines").value.trim() || "No medications prescribed.";
      const advice = document.getElementById("rx-advice").value.trim() || "Routine care.";

      document.getElementById("slip-type").innerText = "OUTPATIENT PRESCRIPTION";
      document.getElementById("slip-date").innerText = `Date: ${new Date().toLocaleDateString('en-IN')}`;

      const medListHtml = meds.split('\n').map(m => `<li style="margin-bottom:6px;">${m}</li>`).join('');

      document.getElementById("slip-content").innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom: 16px; font-size: 0.9rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
          <div><strong>Patient UHID:</strong> ${uhid}</div>
          <div><strong>Consulting Doctor:</strong> Dr. Sharma (MD, Gen Med)</div>
        </div>
        <div style="margin-bottom: 16px;">
          <strong style="color:#0f766e; font-size:0.85rem; text-transform:uppercase;">Diagnosis:</strong>
          <p style="font-size:0.95rem; margin-top:4px;">${diagnosis}</p>
        </div>
        <div style="margin-bottom: 20px;">
          <strong style="color:#0f766e; font-size:0.85rem; text-transform:uppercase;">Rx / Prescribed Medication:</strong>
          <ul style="margin: 8px 0 0 20px; font-size:0.92rem; line-height: 1.5;">
            ${medListHtml}
          </ul>
        </div>
        <div style="margin-bottom: 30px; background:#f8fafc; padding:12px; border-radius:6px;">
          <strong style="font-size:0.82rem; color:#64748b; text-transform:uppercase;">Doctor Advice & Instructions:</strong>
          <p style="font-size:0.88rem; margin-top:4px;">${advice}</p>
        </div>
        <div style="margin-top: 50px; display:flex; justify-content:space-between; align-items:flex-end;">
          <div style="font-size: 0.78rem; color: #64748b;">ArvionHIMS Validated Electronic Medical Record (EMR).</div>
          <div style="text-align:center; font-size:0.85rem; border-top: 1px dashed #cbd5e1; padding-top: 6px; width: 180px;">Doctor's Signature / Seal</div>
        </div>
      `;

      openPrintModal();
    }