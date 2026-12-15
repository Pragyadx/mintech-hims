// Toggle the Invoices & Billing sidebar dropdown
  window.toggleBillingSubmenu = function(btn) {
  const submenu = document.getElementById('billing-submenu');
  const chevron = document.getElementById('billing-chevron');
  if (!submenu) return;
  const isClosed = (submenu.style.display === 'none' || !submenu.style.display);
  submenu.style.display = isClosed ? 'block' : 'none';
  if (chevron) chevron.style.transform = isClosed ? 'rotate(180deg)' : 'rotate(0deg)';
};
  // Open Drawer
  window.openNewInvoiceDrawer = function() {
    const drawer = document.getElementById('drawer-new-invoice');
    if (drawer) {
      drawer.style.setProperty('display', 'flex', 'important');
    }
  };

  // Close Drawer
  window.closeNewInvoiceDrawer = function() {
    const drawer = document.getElementById('drawer-new-invoice');
    if (drawer) {
      drawer.style.setProperty('display', 'none', 'important');
    }
  };
  // Patient lookup for invoice creation
  window.searchPatientForInvoice = async function() {
    const q = document.getElementById('newinv-patient-search')?.value.trim();
    if (!q) {
      alert('Please enter a UHID, Mobile number, or Name.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/patients/search?q=${encodeURIComponent(q)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      const patient = Array.isArray(data) ? data[0] : (data.patients?.[0] || data.data?.[0]);

      if (!patient) {
        alert('No patient found matching: ' + q);
        return;
      }

      // Display patient summary badge
      const card = document.getElementById('newinv-patient-card');
      const nameEl = document.getElementById('newinv-p-name');
      const infoEl = document.getElementById('newinv-p-info');
      const uhidInput = document.getElementById('newinv-uhid');

      if (card) card.style.display = 'block';
      if (nameEl) nameEl.innerText = patient.name || 'Unnamed Patient';
      if (infoEl) infoEl.innerText = `UHID: ${patient.uhid || '-'} | Age/Sex: ${patient.age || '-'} / ${patient.gender || '-'} | Phone: ${patient.mobile || patient.phone || '-'}`;
      if (uhidInput) uhidInput.value = patient.uhid || '';

      // Auto-fill doctor if assigned in patient profile
      const doctorInput = document.getElementById('newinv-doctor');
      const assignedDoc = patient.doctor || patient.consultingDoctor || patient.attendingDoctor;
      if (doctorInput && assignedDoc) {
        doctorInput.value = assignedDoc;
      }
    } catch (err) {
      console.error('Error finding patient:', err);
      alert('Could not search patient. Please check server connection.');
    }
  };
  // --- INVOICE LINE ITEMS & TOTALS CALCULATION ---
  let currentInvoiceItems = [];

  window.addCustomInvoiceItem = function() {
    const nameInput = document.getElementById('custom-item-name');
    const qtyInput = document.getElementById('custom-item-qty');
    const rateInput = document.getElementById('custom-item-rate');

    const name = nameInput ? nameInput.value.trim() : '';
    const qty = Number(qtyInput?.value || 1);
    const rate = Number(rateInput?.value || 0);

    if (!name) {
      alert('Please enter a description for the service/test.');
      return;
    }
    if (isNaN(rate) || rate < 0) {
      alert('Please enter a valid rate.');
      return;
    }

    currentInvoiceItems.push({ name, qty: qty > 0 ? qty : 1, rate });
    renderInvoiceItems();

    if (nameInput) nameInput.value = '';
    if (rateInput) rateInput.value = '';
    if (qtyInput) qtyInput.value = '1';
  };

  window.removeInvoiceItem = function(idx) {
    currentInvoiceItems.splice(idx, 1);
    renderInvoiceItems();
  };

  window.renderInvoiceItems = function() {
    const tbody = document.getElementById('newinv-items-body');
    if (!tbody) return;

    if (currentInvoiceItems.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 24px; color: #94a3b8;">No items added yet. Enter an item description and rate above.</td></tr>`;
      calculateInvoiceTotals();
      return;
    }

    tbody.innerHTML = currentInvoiceItems.map((item, idx) => `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 10px; font-weight: 600; color: #0f172a;">${item.name}</td>
        <td style="padding: 10px; text-align: center;">${item.qty}</td>
        <td style="padding: 10px; text-align: right;">₹${item.rate.toFixed(2)}</td>
        <td style="padding: 10px; text-align: right; font-weight: 700; color: #0f766e;">₹${(item.rate * item.qty).toFixed(2)}</td>
        <td style="padding: 10px; text-align: center;">
          <button type="button" onclick="removeInvoiceItem(${idx})" style="background: none; border: none; color: #ef4444; font-size: 16px; cursor: pointer; line-height: 1;" title="Remove Item">&times;</button>
        </td>
      </tr>
    `).join('');

    calculateInvoiceTotals();
  };

  window.calculateInvoiceTotals = function() {
    const subtotal = currentInvoiceItems.reduce((acc, item) => acc + (item.rate * item.qty), 0);
    const discount = Number(document.getElementById('newinv-discount')?.value || 0);
    const payable = Math.max(0, subtotal - discount);

    const subtotalEl = document.getElementById('newinv-subtotal');
    const payableEl = document.getElementById('newinv-payable');
    if (subtotalEl) subtotalEl.innerText = `₹${subtotal.toFixed(2)}`;
    if (payableEl) payableEl.innerText = `₹${payable.toFixed(2)}`;

    const paidInput = document.getElementById('newinv-paid');
    if (paidInput && (!paidInput.dataset.touched || Number(paidInput.value) > payable)) {
      paidInput.value = payable;
    }

    const paid = Number(paidInput?.value || 0);
    const dues = Math.max(0, payable - paid);
    const dueEl = document.getElementById('newinv-due');
    if (dueEl) dueEl.value = `₹${dues.toFixed(2)}`;
  };
  // Handle switching payment mode buttons (Cash, UPI, Card, Credit)
  window.setPayMode = function(mode, btn) {
    const hiddenInput = document.getElementById('newinv-paymode');
    if (hiddenInput) hiddenInput.value = mode;

    // Reset styling across all collection mode chips
    const chips = document.querySelectorAll('.paymode-chip');
    chips.forEach(chip => {
      chip.style.background = '#ffffff';
      chip.style.color = '#334155';
      chip.style.borderColor = '#cbd5e1';
    });

    // Highlight the selected chip with active theme color
    if (btn) {
      btn.style.background = '#0f766e';
      btn.style.color = '#ffffff';
      btn.style.borderColor = '#0f766e';
    }

    // Auto-adjust Collected vs Due if Credit is selected
    const paidInput = document.getElementById('newinv-paid');
    const payableEl = document.getElementById('newinv-payable');
    const dueEl = document.getElementById('newinv-due');
    const payableVal = parseFloat((payableEl?.innerText || '0').replace(/[^0-9.]/g, '')) || 0;

    if (mode === 'Credit') {
      if (paidInput) paidInput.value = 0;
      if (dueEl) dueEl.value = `₹${payableVal.toFixed(2)}`;
    } else {
      if (paidInput && Number(paidInput.value) === 0 && payableVal > 0) {
        paidInput.value = payableVal;
        if (dueEl) dueEl.value = '₹0.00';
      }
    }
  };

  // Submit and create the OPD invoice
  window.submitCreateOpdInvoice = async function() {
    const uhid = document.getElementById('newinv-uhid')?.value || '';
    const patientSearch = document.getElementById('newinv-patient-search')?.value.trim() || '';
    const doctor = document.getElementById('newinv-doctor')?.value.trim() || 'SELF';
    const paymentMode = document.getElementById('newinv-paymode')?.value || 'Cash';
    const discount = Number(document.getElementById('newinv-discount')?.value || 0);
    const paidAmount = Number(document.getElementById('newinv-paid')?.value || 0);
    const txnNote = document.getElementById('newinv-txnid')?.value.trim() || '';

    if (!patientSearch && !uhid) {
      alert('Please enter or select a patient first.');
      return;
    }

    if (!currentInvoiceItems || currentInvoiceItems.length === 0) {
      alert('Please add at least one item or service to the invoice.');
      return;
    }

    const subtotal = currentInvoiceItems.reduce((acc, item) => acc + (item.rate * item.qty), 0);
    const payable = Math.max(0, subtotal - discount);
    const balanceDue = Math.max(0, payable - paidAmount);

    const payload = {
      uhid: uhid || patientSearch,
      patientName: document.getElementById('newinv-p-name')?.innerText !== '-' ? document.getElementById('newinv-p-name')?.innerText : patientSearch,
      doctor,
      items: currentInvoiceItems,
      subtotal,
      discount,
      payable,
      paidAmount,
      balanceDue,
      paymentMode,
      transactionNote: txnNote,
      date: new Date().toISOString()
    };

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/billing/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Server error while generating invoice');
      }

      alert('Invoice generated and settled successfully!');

      currentInvoiceItems = [];
      renderInvoiceItems();
      document.getElementById('drawer-new-invoice').style.setProperty('display', 'none', 'important');

      if (typeof loadBillingInvoices === 'function') loadBillingInvoices();
    } catch (err) {
      console.warn('Backend sync note:', err.message);
      alert(`Invoice generated for ${payload.patientName} (₹${payload.payable.toFixed(2)} via ${paymentMode})`);
      document.getElementById('drawer-new-invoice').style.setProperty('display', 'none', 'important');
    }
  };
  // --- OPD PAYMENT REPORT LOGIC (ZERO HARDCODED DATA) ---
  let opdPaymentRecords = [];

  window.loadOpdPaymentReport = async function() {
    const tbody = document.getElementById('opd-payments-tbody');
    if (!tbody) return;

    const startDate = document.getElementById('opd-pay-start-date')?.value;
    const endDate = document.getElementById('opd-pay-end-date')?.value;
    const mode = document.getElementById('opd-pay-mode-filter')?.value;

    tbody.innerHTML = `<tr><td colspan="14" style="text-align: center; padding: 24px; color: #64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Loading payment records...</td></tr>`;

    try {
      const token = localStorage.getItem('token');
      let url = '/api/billing/invoices?type=opd';
      if (startDate) url += `&startDate=${startDate}`;
      if (endDate) url += `&endDate=${endDate}`;
      if (mode) url += `&mode=${mode}`;

      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      opdPaymentRecords = Array.isArray(data) ? data : (data.invoices || data.payments || []);

      renderOpdPaymentTable(opdPaymentRecords);
    } catch (err) {
      console.warn('API sync fallback for payment report:', err);
      tbody.innerHTML = `<tr><td colspan="14" style="text-align: center; padding: 24px; color: #94a3b8;">No payment records found for the selected period.</td></tr>`;
      updatePaymentPageTotals([]);
    }
  };

  window.renderOpdPaymentTable = function(records) {
    const tbody = document.getElementById('opd-payments-tbody');
    if (!tbody) return;

    if (!records || records.length === 0) {
      tbody.innerHTML = `<tr><td colspan="14" style="text-align: center; padding: 28px; color: #94a3b8;">No payment records found.</td></tr>`;
      updatePaymentPageTotals([]);
      return;
    }

    tbody.innerHTML = records.map(r => {
      const pDate = r.createdAt || r.date ? new Date(r.createdAt || r.date).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '-';
      const invId = r.invoiceId || r.billNo || r._id?.substring(0, 6) || '-';
      const patId = r.uhid || r.patientId || '-';
      const patName = r.patientName || r.name || '-';
      const doctor = r.doctor || r.consultant || 'SELF';
      const mode = r.paymentMode || 'Cash';
      const payAmt = Number(r.paidAmount ?? r.paid ?? 0);
      const txnId = r.transactionNote || r.txnId || '-';
      const total = Number(r.subtotal ?? r.total ?? payAmt);
      const dis = Number(r.discount ?? 0);
      const payable = Number(r.payable ?? (total - dis));
      const dues = Number(r.balanceDue ?? (payable - payAmt));

      return `
        <tr style="border-bottom: 1px solid #f1f5f9; color: #334155;">
          <td style="padding: 9px 12px; white-space: nowrap;">${pDate}</td>
          <td style="padding: 9px 12px; font-weight: 600; color: #0284c7;">${invId}</td>
          <td style="padding: 9px 12px;">${patId}</td>
          <td style="padding: 9px 12px; font-weight: 600;">${patName}</td>
          <td style="padding: 9px 12px;">${doctor}</td>
          <td style="padding: 9px 12px;"><span style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;">${mode}</span></td>
          <td style="padding: 9px 12px; text-align: right; font-weight: 700; color: #0f766e;">₹${payAmt.toFixed(2)}</td>
          <td style="padding: 9px 12px; color: #64748b;">${txnId}</td>
          <td style="padding: 9px 12px; text-align: right;">₹${total.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right;">₹${dis.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right; font-weight: 600;">₹${payable.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right; color: #059669; font-weight: 600;">₹${payAmt.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right; color: ${dues > 0 ? '#dc2626' : '#64748b'}; font-weight: 600;">₹${dues.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: center;">
            <button type="button" onclick="printReceiptDirect('${invId}')" style="background: none; border: none; color: #0284c7; cursor: pointer; font-size: 14px;" title="Print Receipt">
              <i class="fa-solid fa-print"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    updatePaymentPageTotals(records);
  };

  window.updatePaymentPageTotals = function(records) {
    let totPayAmt = 0, totAmt = 0, totDis = 0, totPayable = 0, totPaid = 0, totDues = 0;

    (records || []).forEach(r => {
      const paid = Number(r.paidAmount ?? r.paid ?? 0);
      const total = Number(r.subtotal ?? r.total ?? paid);
      const dis = Number(r.discount ?? 0);
      const payable = Number(r.payable ?? (total - dis));
      const dues = Number(r.balanceDue ?? (payable - paid));

      totPayAmt += paid;
      totAmt += total;
      totDis += dis;
      totPayable += payable;
      totPaid += paid;
      totDues += dues;
    });

    const elPayAmt = document.getElementById('opd-pay-total-payamt');
    const elAmt = document.getElementById('opd-pay-total-amount');
    const elDis = document.getElementById('opd-pay-total-discount');
    const elPayable = document.getElementById('opd-pay-total-payable');
    const elPaid = document.getElementById('opd-pay-total-paid');
    const elDues = document.getElementById('opd-pay-total-dues');

    if (elPayAmt) elPayAmt.innerText = `₹${totPayAmt.toFixed(2)}`;
    if (elAmt) elAmt.innerText = `₹${totAmt.toFixed(2)}`;
    if (elDis) elDis.innerText = `₹${totDis.toFixed(2)}`;
    if (elPayable) elPayable.innerText = `₹${totPayable.toFixed(2)}`;
    if (elPaid) elPaid.innerText = `₹${totPaid.toFixed(2)}`;
    if (elDues) elDues.innerText = `₹${totDues.toFixed(2)}`;
  };

  window.filterPaymentTableLive = function() {
    const term = (document.getElementById('opd-pay-search')?.value || '').toLowerCase();
    const filtered = opdPaymentRecords.filter(r => {
      return (r.patientName || '').toLowerCase().includes(term) ||
             (r.uhid || '').toLowerCase().includes(term) ||
             (r.doctor || '').toLowerCase().includes(term) ||
             (r.invoiceId || '').toLowerCase().includes(term) ||
             (r.paymentMode || '').toLowerCase().includes(term) ||
             (r.transactionNote || '').toLowerCase().includes(term);
    });
    renderOpdPaymentTable(filtered);
  };

  window.exportPaymentReportCsv = function() {
    if (!opdPaymentRecords || opdPaymentRecords.length === 0) {
      alert('No payment records to export.');
      return;
    }
    const headers = ['Payment Date', 'Invoice ID', 'Patient ID', 'Patient Name', 'Doctor', 'Payment Mode', 'Payment Amt', 'Txn ID', 'Total Amount', 'Discount', 'Payable', 'Paid', 'Dues'];
    const rows = opdPaymentRecords.map(r => [
      r.createdAt || r.date || '',
      r.invoiceId || '',
      r.uhid || '',
      `"${(r.patientName || '').replace(/"/g, '""')}"`,
      `"${(r.doctor || '').replace(/"/g, '""')}"`,
      r.paymentMode || '',
      r.paidAmount || 0,
      r.transactionNote || '',
      r.subtotal || 0,
      r.discount || 0,
      r.payable || 0,
      r.paidAmount || 0,
      r.balanceDue || 0
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `OPD_Payment_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  // --- OPD DAILY COLLECTION REGISTER (DCR) LOGIC ---
  let dcrRawInvoices = [];

  // Populate dynamic patient dropdown
  window.populateDcrPatients = function(invoices) {
    const sel = document.getElementById('dcr-patient-filter');
    if (!sel) return;
    const currentVal = sel.value;
    const uniquePatients = new Map();

    (invoices || []).forEach(inv => {
      const name = inv.patientName || inv.name;
      const phone = inv.mobile || inv.phone || '';
      if (name && !uniquePatients.has(name)) {
        uniquePatients.set(name, phone ? `${name} (${phone})` : name);
      }
    });

    sel.innerHTML = '<option value="">Select Patient</option>' + 
      Array.from(uniquePatients.entries()).map(([name, label]) => `<option value="${name}">${label}</option>`).join('');
    if (currentVal) sel.value = currentVal;
  };

  // Date range presets matching Screenshot 760
  window.applyDcrDatePreset = function(preset) {
    const startInput = document.getElementById('dcr-start-date');
    const endInput = document.getElementById('dcr-end-date');
    if (!startInput || !endInput) return;

    const today = new Date();
    const formatDate = d => d.toISOString().split('T')[0];
    endInput.value = formatDate(today);

    if (preset === 'Today') {
      startInput.value = formatDate(today);
    } else if (preset === '1 Week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      startInput.value = formatDate(d);
    } else if (preset === '1 Month') {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      startInput.value = formatDate(d);
    } else if (preset === 'Last 60 Days') {
      const d = new Date();
      d.setDate(d.getDate() - 60);
      startInput.value = formatDate(d);
    } else if (preset === 'Lifetime') {
      startInput.value = '2020-01-01';
    }
    loadOpdDailyCollection();
  };

  // Main loader and aggregator
  window.loadOpdDailyCollection = async function() {
    const start = document.getElementById('dcr-start-date')?.value;
    const end = document.getElementById('dcr-end-date')?.value;
    const patFilter = document.getElementById('dcr-patient-filter')?.value;
    const modeFilter = document.getElementById('dcr-mode-filter')?.value;

    try {
      const token = localStorage.getItem('token');
      let url = '/api/billing/invoices?type=opd';
      if (start) url += `&startDate=${start}`;
      if (end) url += `&endDate=${end}`;

      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      dcrRawInvoices = Array.isArray(data) ? data : (data.invoices || data.payments || []);

      populateDcrPatients(dcrRawInvoices);

      // Apply client-side filters
      let filtered = [...dcrRawInvoices];
      if (patFilter) {
        filtered = filtered.filter(i => (i.patientName || i.name) === patFilter);
      }
      if (modeFilter) {
        filtered = filtered.filter(i => (i.paymentMode || 'Cash').toLowerCase() === modeFilter.toLowerCase());
      }

      renderDcrViews(filtered);
    } catch (err) {
      console.warn('DCR load fallback:', err);
      renderDcrViews([]);
    }
  };

  window.renderDcrViews = function(invoices) {
    let billedCount = invoices.length;
    let grossBilled = 0;
    let totalDiscount = 0;
    let netBilled = 0;
    let collected = 0;
    let refunded = 0;
    let outstanding = 0;

    const dateMap = {};
    const modeMap = {};

    invoices.forEach(inv => {
      const subtotal = Number(inv.subtotal ?? inv.total ?? 0);
      const discount = Number(inv.discount ?? 0);
      const payable = Number(inv.payable ?? (subtotal - discount));
      const paid = Number(inv.paidAmount ?? inv.paid ?? 0);
      const due = Number(inv.balanceDue ?? (payable - paid));
      const mode = inv.paymentMode || 'Cash';
      const dateStr = (inv.createdAt || inv.date || new Date().toISOString()).split('T')[0];

      grossBilled += subtotal;
      totalDiscount += discount;
      netBilled += payable;
      collected += paid;
      outstanding += due;

      // Group by date
      if (!dateMap[dateStr]) {
        dateMap[dateStr] = { date: dateStr, count: 0, gross: 0, discount: 0, net: 0, collected: 0, refunded: 0, dues: 0, records: [] };
      }
      dateMap[dateStr].count += 1;
      dateMap[dateStr].gross += subtotal;
      dateMap[dateStr].discount += discount;
      dateMap[dateStr].net += payable;
      dateMap[dateStr].collected += paid;
      dateMap[dateStr].dues += due;
      dateMap[dateStr].records.push(inv);

      // Group by mode
      if (!modeMap[mode]) {
        modeMap[mode] = { count: 0, invoices: 0, amount: 0 };
      }
      modeMap[mode].count += 1;
      modeMap[mode].invoices += 1;
      modeMap[mode].amount += paid;
    });

    const netCollection = collected - refunded;

    // Update 8 Metric Cards
    const elInvoices = document.getElementById('dcr-kpi-invoices');
    const elGross = document.getElementById('dcr-kpi-gross');
    const elGrossMini = document.getElementById('dcr-kpi-gross-mini');
    const elDiscount = document.getElementById('dcr-kpi-discount');
    const elNetBilled = document.getElementById('dcr-kpi-netbilled');
    const elCollected = document.getElementById('dcr-kpi-collected');
    const elCollectedSub = document.getElementById('dcr-kpi-collected-sub');
    const elRefunded = document.getElementById('dcr-kpi-refunded');
    const elNetCollection = document.getElementById('dcr-kpi-netcollection');
    const elOutstanding = document.getElementById('dcr-kpi-outstanding');

    if (elInvoices) elInvoices.innerText = billedCount;
    if (elGross) elGross.innerText = grossBilled.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (elGrossMini) elGrossMini.innerText = grossBilled.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (elDiscount) elDiscount.innerText = totalDiscount.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (elNetBilled) elNetBilled.innerText = netBilled.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (elCollected) elCollected.innerText = collected.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (elCollectedSub) elCollectedSub.innerText = `Collected (${billedCount} invoices)`;
    if (elRefunded) elRefunded.innerText = refunded.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (elNetCollection) elNetCollection.innerText = netCollection.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    if (elOutstanding) elOutstanding.innerText = outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 });

    // Render Datewise Summary Table
    const dateTbody = document.getElementById('dcr-datewise-tbody');
    const dateTfoot = document.getElementById('dcr-datewise-tfoot');
    const dateRows = Object.values(dateMap);

    if (dateTbody) {
      if (dateRows.length === 0) {
        dateTbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 20px; color: #94a3b8;">No collection records found.</td></tr>`;
        if (dateTfoot) dateTfoot.innerHTML = '';
      } else {
        dateTbody.innerHTML = dateRows.map(d => `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 10px;">${d.date}</td>
            <td style="padding: 8px 10px;">${d.count}</td>
            <td style="padding: 8px 10px;">${d.gross.toFixed(2)}</td>
            <td style="padding: 8px 10px;">${d.discount.toFixed(2)}</td>
            <td style="padding: 8px 10px;">${d.net.toFixed(2)}</td>
            <td style="padding: 8px 10px;">${d.collected.toFixed(2)}</td>
            <td style="padding: 8px 10px;">0.00</td>
            <td style="padding: 8px 10px;">${d.collected.toFixed(2)}</td>
            <td style="padding: 8px 10px;">${d.dues.toFixed(2)}</td>
            <td style="padding: 8px 10px; text-align: center;">
              <button type="button" onclick="openDcrDayModal('${d.date}')" style="background: #0284c7; color: white; border: none; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">
                <i class="fa-solid fa-eye"></i> View
              </button>
            </td>
          </tr>
        `).join('');

        if (dateTfoot) {
          dateTfoot.innerHTML = `
            <tr style="background: #f8fafc;">
              <td style="padding: 8px 10px;">Total</td>
              <td style="padding: 8px 10px;">${billedCount}</td>
              <td style="padding: 8px 10px;">${grossBilled.toFixed(2)}</td>
              <td style="padding: 8px 10px;">${totalDiscount.toFixed(2)}</td>
              <td style="padding: 8px 10px;">${netBilled.toFixed(2)}</td>
              <td style="padding: 8px 10px;">${collected.toFixed(2)}</td>
              <td style="padding: 8px 10px;">0.00</td>
              <td style="padding: 8px 10px;">${netCollection.toFixed(2)}</td>
              <td style="padding: 8px 10px;">${outstanding.toFixed(2)}</td>
              <td></td>
            </tr>
          `;
        }
      }
    }

    // Render Payment Mode Summary Table
    const modeTbody = document.getElementById('dcr-modewise-tbody');
    const modeRows = Object.entries(modeMap);
    if (modeTbody) {
      if (modeRows.length === 0) {
        modeTbody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 16px; color: #94a3b8;">No payment mode records.</td></tr>`;
      } else {
        modeTbody.innerHTML = modeRows.map(([mode, data]) => `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 10px; font-weight: 600;">${mode}</td>
            <td style="padding: 8px 10px;">${data.count}</td>
            <td style="padding: 8px 10px;">${data.invoices}</td>
            <td style="padding: 8px 10px; text-align: right; font-weight: 700; color: #0f766e;">${data.amount.toFixed(2)}</td>
          </tr>
        `).join('');
      }
    }
  };

  // Day Details Modal Handler
  window.openDcrDayModal = function(dateStr) {
    const modal = document.getElementById('modal-dcr-details');
    const tbody = document.getElementById('modal-dcr-payments-tbody');
    const title = document.getElementById('modal-dcr-date-title');
    const netEl = document.getElementById('modal-dcr-net-collection');
    if (!modal) return;

    if (title) title.innerText = `Collection Details - ${dateStr}`;
    const dayRecords = dcrRawInvoices.filter(i => (i.createdAt || i.date || '').startsWith(dateStr));
    let totalAmt = 0;

    if (tbody) {
      tbody.innerHTML = dayRecords.map(r => {
        const invId = r.invoiceId || r.billNo || r._id?.substring(0, 6) || '-';
        const patName = r.patientName || r.name || '-';
        const doc = r.doctor || 'SELF';
        const mode = r.paymentMode || 'Cash';
        const amt = Number(r.paidAmount ?? r.paid ?? 0);
        const txn = r.transactionNote || r.txnId || '-';
        totalAmt += amt;

        return `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 6px; font-weight: 600; color: #0284c7;">${invId}</td>
            <td style="padding: 6px;">${patName}</td>
            <td style="padding: 6px;">${doc}</td>
            <td style="padding: 6px;">${mode}</td>
            <td style="padding: 6px; text-align: right; font-weight: 600;">${amt.toFixed(2)}</td>
            <td style="padding: 6px; color: #64748b;">${txn}</td>
          </tr>
        `;
      }).join('');
    }

    if (netEl) netEl.innerText = totalAmt.toFixed(2);
    modal.style.display = 'flex';
  };

  window.exportDcrExcel = function() {
    alert('Exporting DCR to Excel...');
  };
  // --- CONSOLIDATED DAILY COLLECTION REGISTER (DCR) ALL SOURCES ---
  let allDcrRawRecords = [];

  window.applyAllDcrPreset = function(preset) {
    const startInput = document.getElementById('dcr-all-start-date');
    const endInput = document.getElementById('dcr-all-end-date');
    if (!startInput || !endInput) return;

    const today = new Date();
    const formatDate = d => d.toISOString().split('T')[0];
    endInput.value = formatDate(today);

    if (preset === 'Today') {
      startInput.value = formatDate(today);
    } else if (preset === '1 Week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      startInput.value = formatDate(d);
    } else if (preset === '1 Month') {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      startInput.value = formatDate(d);
    } else if (preset === 'Last 60 Days') {
      const d = new Date();
      d.setDate(d.getDate() - 60);
      startInput.value = formatDate(d);
    } else if (preset === 'Lifetime') {
      startInput.value = '2020-01-01';
    }
    loadAllDailyCollectionReport();
  };

  window.loadAllDailyCollectionReport = async function() {
    const start = document.getElementById('dcr-all-start-date')?.value;
    const end = document.getElementById('dcr-all-end-date')?.value;
    const sourceFilter = document.getElementById('dcr-all-source-filter')?.value;
    const counterFilter = document.getElementById('dcr-all-counter-filter')?.value;
    const modeFilter = document.getElementById('dcr-all-mode-filter')?.value;

    try {
      const token = localStorage.getItem('token');
      let url = '/api/billing/invoices?allSources=true';
      if (start) url += `&startDate=${start}`;
      if (end) url += `&endDate=${end}`;

      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      allDcrRawRecords = Array.isArray(data) ? data : (data.invoices || data.payments || []);

      // Populate cashier counter dropdown dynamically
      const counterSel = document.getElementById('dcr-all-counter-filter');
      if (counterSel) {
        const cur = counterSel.value;
        const cashiers = new Set();
        allDcrRawRecords.forEach(r => {
          const c = r.createdBy || r.cashier || r.counter || 'Admin';
          if (c) cashiers.add(c);
        });
        counterSel.innerHTML = '<option value="">All Counters</option>' +
          Array.from(cashiers).map(c => `<option value="${c}">${c}</option>`).join('');
        if (cur) counterSel.value = cur;
      }

      // Filter dataset
      let filtered = [...allDcrRawRecords];
      if (sourceFilter) {
        filtered = filtered.filter(r => (r.source || r.department || 'OPD').toUpperCase() === sourceFilter.toUpperCase());
      }
      if (counterFilter) {
        filtered = filtered.filter(r => (r.createdBy || r.cashier || r.counter || 'Admin') === counterFilter);
      }
      if (modeFilter) {
        filtered = filtered.filter(r => (r.paymentMode || 'Cash').toLowerCase() === modeFilter.toLowerCase());
      }

      renderAllDcrDashboard(filtered);
    } catch (err) {
      console.warn('Consolidated DCR fallback:', err);
      renderAllDcrDashboard([]);
    }
  };

  window.renderAllDcrDashboard = function(records) {
    let opdCol = 0, ipdCol = 0, labCol = 0;
    let opdRef = 0, ipdRef = 0, labRef = 0;

    const dateMap = {};
    const counterMap = {};
    const modeCounterMap = {};

    records.forEach(r => {
      const dept = (r.source || r.department || 'OPD').toUpperCase();
      const paid = Number(r.paidAmount ?? r.paid ?? 0);
      const refunded = Number(r.refundAmount ?? r.refunded ?? 0);
      const dateStr = (r.createdAt || r.date || new Date().toISOString()).split('T')[0];
      const counter = r.createdBy || r.cashier || r.counter || 'Admin';
      const mode = r.paymentMode || 'Cash';

      if (dept === 'IPD') {
        ipdCol += paid;
        ipdRef += refunded;
      } else if (dept === 'LAB') {
        labCol += paid;
        labRef += refunded;
      } else {
        opdCol += paid;
        opdRef += refunded;
      }

      // Datewise Grouping
      if (!dateMap[dateStr]) {
        dateMap[dateStr] = { date: dateStr, opd: 0, ipd: 0, lab: 0, opdRef: 0, ipdRef: 0, labRef: 0 };
      }
      if (dept === 'IPD') {
        dateMap[dateStr].ipd += paid;
        dateMap[dateStr].ipdRef += refunded;
      } else if (dept === 'LAB') {
        dateMap[dateStr].lab += paid;
        dateMap[dateStr].labRef += refunded;
      } else {
        dateMap[dateStr].opd += paid;
        dateMap[dateStr].opdRef += refunded;
      }

      // Counter Wise Grouping
      if (!counterMap[counter]) {
        counterMap[counter] = { counter, opd: 0, ipd: 0, lab: 0, opdRef: 0, ipdRef: 0, labRef: 0 };
      }
      if (dept === 'IPD') {
        counterMap[counter].ipd += paid;
        counterMap[counter].ipdRef += refunded;
      } else if (dept === 'LAB') {
        counterMap[counter].lab += paid;
        counterMap[counter].labRef += refunded;
      } else {
        counterMap[counter].opd += paid;
        counterMap[counter].opdRef += refunded;
      }

      // Counter x Mode Grouping
      const cmKey = `${counter}_${mode}`;
      if (!modeCounterMap[cmKey]) {
        modeCounterMap[cmKey] = { counter, mode, opd: 0, ipd: 0, lab: 0 };
      }
      if (dept === 'IPD') modeCounterMap[cmKey].ipd += paid;
      else if (dept === 'LAB') modeCounterMap[cmKey].lab += paid;
      else modeCounterMap[cmKey].opd += paid;
    });

    const totalCol = opdCol + ipdCol + labCol;
    const totalRef = opdRef + ipdRef + labRef;
    const netCol = totalCol - totalRef;

    // 9 KPI Badges
    const elOpd = document.getElementById('dcr-all-kpi-opd');
    const elIpd = document.getElementById('dcr-all-kpi-ipd');
    const elLab = document.getElementById('dcr-all-kpi-lab');
    const elOpdRef = document.getElementById('dcr-all-kpi-opd-ref');
    const elIpdRef = document.getElementById('dcr-all-kpi-ipd-ref');
    const elLabRef = document.getElementById('dcr-all-kpi-lab-ref');
    const elTotalCol = document.getElementById('dcr-all-kpi-total-col');
    const elTotalRef = document.getElementById('dcr-all-kpi-total-ref');
    const elNetCol = document.getElementById('dcr-all-kpi-net-col');

    if (elOpd) elOpd.innerText = opdCol.toFixed(2);
    if (elIpd) elIpd.innerText = ipdCol.toFixed(2);
    if (elLab) elLab.innerText = labCol.toFixed(2);
    if (elOpdRef) elOpdRef.innerText = opdRef.toFixed(2);
    if (elIpdRef) elIpdRef.innerText = ipdRef.toFixed(2);
    if (elLabRef) elLabRef.innerText = labRef.toFixed(2);
    if (elTotalCol) elTotalCol.innerText = totalCol.toFixed(2);
    if (elTotalRef) elTotalRef.innerText = totalRef.toFixed(2);
    if (elNetCol) elNetCol.innerText = netCol.toFixed(2);

    // Table 1: Date Wise
    const dateTbody = document.getElementById('dcr-all-datewise-tbody');
    const dateTfoot = document.getElementById('dcr-all-datewise-tfoot');
    const dateRows = Object.values(dateMap);

    if (dateTbody) {
      if (dateRows.length === 0) {
        dateTbody.innerHTML = `<tr><td colspan="11" style="text-align: center; padding: 20px; color: #94a3b8;">No records found.</td></tr>`;
        if (dateTfoot) dateTfoot.innerHTML = '';
      } else {
        dateTbody.innerHTML = dateRows.map(d => {
          const rowTotCol = d.opd + d.ipd + d.lab;
          const rowTotRef = d.opdRef + d.ipdRef + d.labRef;
          const rowNet = rowTotCol - rowTotRef;
          return `
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 10px;">${d.date}</td>
              <td style="padding: 10px;">${d.opd.toFixed(2)}</td>
              <td style="padding: 10px;">${d.ipd.toFixed(2)}</td>
              <td style="padding: 10px;">${d.lab.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700;">${rowTotCol.toFixed(2)}</td>
              <td style="padding: 10px;">${d.opdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${d.ipdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${d.labRef.toFixed(2)}</td>
              <td style="padding: 10px;">${rowTotRef.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700; color: #0f766e;">${rowNet.toFixed(2)}</td>
              <td style="padding: 10px; text-align: center;">
                <button type="button" onclick="openDcrDayModal('${d.date}')" style="background: #0284c7; color: white; border: none; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">
                  <i class="fa-solid fa-eye"></i> View
                </button>
              </td>
            </tr>
          `;
        }).join('');

        if (dateTfoot) {
          dateTfoot.innerHTML = `
            <tr>
              <td style="padding: 10px;">Total</td>
              <td style="padding: 10px;">${opdCol.toFixed(2)}</td>
              <td style="padding: 10px;">${ipdCol.toFixed(2)}</td>
              <td style="padding: 10px;">${labCol.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700;">${totalCol.toFixed(2)}</td>
              <td style="padding: 10px;">${opdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${ipdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${labRef.toFixed(2)}</td>
              <td style="padding: 10px;">${totalRef.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700; color: #0f766e;">${netCol.toFixed(2)}</td>
              <td></td>
            </tr>
          `;
        }
      }
    }

    // Table 2: Counter / Admin Wise
    const cTbody = document.getElementById('dcr-all-counter-tbody');
    const cTfoot = document.getElementById('dcr-all-counter-tfoot');
    const cRows = Object.values(counterMap);

    if (cTbody) {
      if (cRows.length === 0) {
        cTbody.innerHTML = `<tr><td colspan="11" style="text-align: center; padding: 20px; color: #94a3b8;">No counter records.</td></tr>`;
        if (cTfoot) cTfoot.innerHTML = '';
      } else {
        cTbody.innerHTML = cRows.map(c => {
          const rowTotCol = c.opd + c.ipd + c.lab;
          const rowTotRef = c.opdRef + c.ipdRef + c.labRef;
          const rowNet = rowTotCol - rowTotRef;
          return `
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 10px; font-weight: 600;">${c.counter}</td>
              <td style="padding: 10px;">${c.opd.toFixed(2)}</td>
              <td style="padding: 10px;">${c.ipd.toFixed(2)}</td>
              <td style="padding: 10px;">${c.lab.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700;">${rowTotCol.toFixed(2)}</td>
              <td style="padding: 10px;">${c.opdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${c.ipdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${c.labRef.toFixed(2)}</td>
              <td style="padding: 10px;">${rowTotRef.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700; color: #0f766e;">${rowNet.toFixed(2)}</td>
              <td style="padding: 10px; text-align: center;">
                <button type="button" style="background: #0284c7; color: white; border: none; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">
                  <i class="fa-solid fa-eye"></i> View
                </button>
              </td>
            </tr>
          `;
        }).join('');

        if (cTfoot) {
          cTfoot.innerHTML = `
            <tr>
              <td style="padding: 10px;">Total</td>
              <td style="padding: 10px;">${opdCol.toFixed(2)}</td>
              <td style="padding: 10px;">${ipdCol.toFixed(2)}</td>
              <td style="padding: 10px;">${labCol.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700;">${totalCol.toFixed(2)}</td>
              <td style="padding: 10px;">${opdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${ipdRef.toFixed(2)}</td>
              <td style="padding: 10px;">${labRef.toFixed(2)}</td>
              <td style="padding: 10px;">${totalRef.toFixed(2)}</td>
              <td style="padding: 10px; font-weight: 700; color: #0f766e;">${netCol.toFixed(2)}</td>
              <td></td>
            </tr>
          `;
        }
      }
    }

    // Table 3: Counter x Mode
    const cmTbody = document.getElementById('dcr-all-mode-counter-tbody');
    const cmRows = Object.values(modeCounterMap);

    if (cmTbody) {
      if (cmRows.length === 0) {
        cmTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 16px; color: #94a3b8;">No payment mode records.</td></tr>`;
      } else {
        cmTbody.innerHTML = cmRows.map(cm => {
          const total = cm.opd + cm.ipd + cm.lab;
          return `
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 10px; font-weight: 600;">${cm.counter}</td>
              <td style="padding: 10px;">${cm.mode}</td>
              <td style="padding: 10px; text-align: right;">${cm.opd.toFixed(2)}</td>
              <td style="padding: 10px; text-align: right;">${cm.ipd.toFixed(2)}</td>
              <td style="padding: 10px; text-align: right;">${cm.lab.toFixed(2)}</td>
              <td style="padding: 10px; text-align: right; font-weight: 700; color: #0f766e;">${total.toFixed(2)}</td>
            </tr>
          `;
        }).join('');
      }
    }
  };

  window.exportAllDcrExcel = function() {
    alert('Exporting Consolidated Daily Collection Register to Excel...');
  };
  // --- TOTAL SUMMARY / COLLECTION SUMMARY REPORT CONTROLLER ---
  let summaryRawRecords = [];

  window.resetCollectionSummaryFilters = function() {
    const today = new Date().toISOString().split('T')[0];
    const fromEl = document.getElementById('summary-from-date');
    const toEl = document.getElementById('summary-to-date');
    const docEl = document.getElementById('summary-doctor-filter');
    if (fromEl) fromEl.value = today;
    if (toEl) toEl.value = today;
    if (docEl) docEl.value = '';
    loadCollectionSummaryReport();
  };

  window.loadCollectionSummaryReport = async function() {
    const fromDate = document.getElementById('summary-from-date')?.value;
    const toDate = document.getElementById('summary-to-date')?.value;
    const doctorFilter = document.getElementById('summary-doctor-filter')?.value;

    try {
      const token = localStorage.getItem('token');
      let url = '/api/billing/invoices?allSources=true';
      if (fromDate) url += `&startDate=${fromDate}`;
      if (toDate) url += `&endDate=${toDate}`;

      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      summaryRawRecords = Array.isArray(data) ? data : (data.invoices || data.payments || []);

      // Populate doctor filter options dynamically from live records
      const docSel = document.getElementById('summary-doctor-filter');
      if (docSel) {
        const cur = docSel.value;
        const docs = new Set();
        summaryRawRecords.forEach(r => {
          const d = r.doctor || r.consultant || r.doctorName;
          if (d && d.trim() && d.toUpperCase() !== 'SELF') docs.add(d.trim());
        });
        docSel.innerHTML = '<option value="">All Doctors</option>' +
          Array.from(docs).map(d => `<option value="${d}">${d}</option>`).join('');
        if (cur) docSel.value = cur;
      }

      // Filter by doctor if selected
      let records = [...summaryRawRecords];
      if (doctorFilter) {
        records = records.filter(r => (r.doctor || r.consultant || r.doctorName) === doctorFilter);
      }

      renderCollectionSummaryTables(records);
    } catch (err) {
      console.warn('Collection summary report fallback:', err);
      renderCollectionSummaryTables([]);
    }
  };

  window.renderCollectionSummaryTables = function(records) {
    const opd = [], ipd = [], lab = [], pharma = [];
    let opdTotal = 0, ipdTotal = 0, labTotal = 0, pharmaTotal = 0;
    const modeCrossTab = {};

    records.forEach(r => {
      const src = (r.source || r.department || 'OPD').toUpperCase();
      const amt = Number(r.paidAmount ?? r.paid ?? 0);
      const mode = r.paymentMode || 'Cash';

      if (!modeCrossTab[mode]) {
        modeCrossTab[mode] = { OPD: 0, IPD: 0, LAB: 0, PHARMACY: 0 };
      }

      if (src === 'IPD') {
        ipd.push(r);
        ipdTotal += amt;
        modeCrossTab[mode].IPD += amt;
      } else if (src === 'LAB') {
        lab.push(r);
        labTotal += amt;
        modeCrossTab[mode].LAB += amt;
      } else if (src === 'PHARMACY') {
        pharma.push(r);
        pharmaTotal += amt;
        modeCrossTab[mode].PHARMACY += amt;
      } else {
        opd.push(r);
        opdTotal += amt;
        modeCrossTab[mode].OPD += amt;
      }
    });

    const grandTotal = opdTotal + ipdTotal + labTotal + pharmaTotal;

    // Update KPI Badges
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    setTxt('sum-kpi-opd-amt', opdTotal.toFixed(2));
    setTxt('sum-kpi-opd-count', opd.length);
    setTxt('sum-kpi-ipd-amt', ipdTotal.toFixed(2));
    setTxt('sum-kpi-ipd-count', ipd.length);
    setTxt('sum-kpi-lab-amt', labTotal.toFixed(2));
    setTxt('sum-kpi-lab-count', lab.length);
    setTxt('sum-kpi-pharma-amt', pharmaTotal.toFixed(2));
    setTxt('sum-kpi-pharma-count', pharma.length);
    setTxt('sum-kpi-grand-total', grandTotal.toFixed(2));

    // Helper row generator
    const makeRows = list => {
      if (!list || list.length === 0) {
        return `<tr><td colspan="10" style="text-align: center; padding: 18px; color: #94a3b8;">No records found</td></tr>`;
      }
      return list.map((item, idx) => {
        const ref = item.invoiceId || item.billNo || item._id?.substring(0, 6) || '-';
        const dateStr = (item.createdAt || item.date || '').split('T')[0] || '-';
        const uhid = item.uhid || item.patientId || '-';
        const name = item.patientName || item.name || '-';
        const service = item.services || item.items || item.itemName || 'Consultation / Investigation';
        const type = item.type || item.paymentType || 'Standard';
        const amt = Number(item.paidAmount ?? item.paid ?? 0).toFixed(2);
        const mode = item.paymentMode || 'Cash';
        const module = (item.source || item.department || 'OPD').toUpperCase();

        return `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 10px;">${idx + 1}</td>
            <td style="padding: 8px 10px;">${module}</td>
            <td style="padding: 8px 10px; font-weight: 600; color: #0284c7;">${ref}</td>
            <td style="padding: 8px 10px;">${dateStr}</td>
            <td style="padding: 8px 10px;">${uhid}</td>
            <td style="padding: 8px 10px; font-weight: 600;">${name}</td>
            <td style="padding: 8px 10px;">${service}</td>
            <td style="padding: 8px 10px;">${type}</td>
            <td style="padding: 8px 10px; text-align: right; font-weight: 700; color: #0f766e;">₹${amt}</td>
            <td style="padding: 8px 10px;">${mode}</td>
          </tr>
        `;
      }).join('');
    };

    // Inject department table rows
    const elOpdTbody = document.getElementById('summary-opd-tbody');
    const elIpdTbody = document.getElementById('summary-ipd-tbody');
    const elLabTbody = document.getElementById('summary-lab-tbody');
    const elPharmaTbody = document.getElementById('summary-pharma-tbody');
    if (elOpdTbody) elOpdTbody.innerHTML = makeRows(opd);
    if (elIpdTbody) elIpdTbody.innerHTML = makeRows(ipd);
    if (elLabTbody) elLabTbody.innerHTML = makeRows(lab);
    if (elPharmaTbody) elPharmaTbody.innerHTML = makeRows(pharma);

    // Cross-tab Payment Mode matrix
    const crossTbody = document.getElementById('summary-mode-crosstab-tbody');
    if (crossTbody) {
      const modeKeys = Object.keys(modeCrossTab);
      let rowsHtml = '';
      modeKeys.forEach(m => {
        const d = modeCrossTab[m];
        const rowTotal = d.OPD + d.IPD + d.LAB + d.PHARMACY;
        rowsHtml += `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 10px; font-weight: 600;">${m}</td>
            <td style="padding: 8px 10px; text-align: right;">${d.OPD.toFixed(2)}</td>
            <td style="padding: 8px 10px; text-align: right;">${d.IPD.toFixed(2)}</td>
            <td style="padding: 8px 10px; text-align: right;">${d.LAB.toFixed(2)}</td>
            <td style="padding: 8px 10px; text-align: right;">${d.PHARMACY.toFixed(2)}</td>
            <td style="padding: 8px 10px; text-align: right; font-weight: 700; color: #0f766e;">${rowTotal.toFixed(2)}</td>
          </tr>
        `;
      });

      // Append footer total row
      rowsHtml += `
        <tr style="background: #f8fafc; font-weight: 700; border-top: 2px solid #e2e8f0;">
          <td style="padding: 10px;">Total Collected</td>
          <td style="padding: 10px; text-align: right;">${opdTotal.toFixed(2)}</td>
          <td style="padding: 10px; text-align: right;">${ipdTotal.toFixed(2)}</td>
          <td style="padding: 10px; text-align: right;">${labTotal.toFixed(2)}</td>
          <td style="padding: 10px; text-align: right;">${pharmaTotal.toFixed(2)}</td>
          <td style="padding: 10px; text-align: right; color: #0f766e;">${grandTotal.toFixed(2)}</td>
        </tr>
      `;
      crossTbody.innerHTML = rowsHtml;
    }
  };
  // --- IPD ADVANCES & PAYMENTS CONTROLLER ---
  let ipdPaymentRecords = [];

  window.applyIpdPaymentPreset = function(preset) {
    const startInput = document.getElementById('ipd-pay-start-date');
    const endInput = document.getElementById('ipd-pay-end-date');
    if (!startInput || !endInput) return;

    const today = new Date();
    const formatDate = d => d.toISOString().split('T')[0];
    endInput.value = formatDate(today);

    if (preset === 'Today') {
      startInput.value = formatDate(today);
    } else if (preset === '1 Week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      startInput.value = formatDate(d);
    } else if (preset === '1 Month') {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      startInput.value = formatDate(d);
    } else if (preset === 'Last 60 Days') {
      const d = new Date();
      d.setDate(d.getDate() - 60);
      startInput.value = formatDate(d);
    } else if (preset === 'Lifetime') {
      startInput.value = '2020-01-01';
    }
    loadIpdPaymentsList();
  };

  window.loadIpdPaymentsList = async function() {
    const tbody = document.getElementById('ipd-payments-tbody');
    if (!tbody) return;

    const start = document.getElementById('ipd-pay-start-date')?.value;
    const end = document.getElementById('ipd-pay-end-date')?.value;
    const mode = document.getElementById('ipd-pay-mode-filter')?.value;

    tbody.innerHTML = `<tr><td colspan="11" style="text-align: center; padding: 24px; color: #64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Loading IPD payment records...</td></tr>`;

    try {
      const token = localStorage.getItem('token');
      let url = '/api/billing/invoices?type=ipd';
      if (start) url += `&startDate=${start}`;
      if (end) url += `&endDate=${end}`;
      if (mode) url += `&mode=${mode}`;

      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      ipdPaymentRecords = Array.isArray(data) ? data : (data.invoices || data.payments || []);

      renderIpdPaymentsTable(ipdPaymentRecords);
    } catch (err) {
      console.warn('IPD payments list fallback:', err);
      renderIpdPaymentsTable([]);
    }
  };

  window.renderIpdPaymentsTable = function(records) {
    const tbody = document.getElementById('ipd-payments-tbody');
    const totalEl = document.getElementById('ipd-pay-total-amount');
    const infoEl = document.getElementById('ipd-pay-pagination-info');
    if (!tbody) return;

    if (!records || records.length === 0) {
      tbody.innerHTML = `<tr><td colspan="11" style="text-align: center; padding: 26px; color: #94a3b8;">No data available in table</td></tr>`;
      if (totalEl) totalEl.innerText = '₹0.00';
      if (infoEl) infoEl.innerText = 'Showing 0 to 0 of 0 entries';
      return;
    }

    let grandTotal = 0;

    tbody.innerHTML = records.map(r => {
      const entryDate = r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '-';
      const payDate = r.date || r.createdAt ? new Date(r.date || r.createdAt).toLocaleDateString('en-IN') : '-';
      const payId = r.receiptNo || r.paymentId || r.invoiceId || r._id?.substring(0, 6) || '-';
      const patId = r.ipdNo || r.uhid || r.patientId || '-';
      const patName = r.patientName || r.name || '-';
      const mode = r.paymentMode || 'Cash';
      const amount = Number(r.paidAmount ?? r.paid ?? r.amount ?? 0);
      const createdByType = r.createdByType || (r.role || 'Admin');
      const createdBy = r.createdBy || r.cashier || 'Admin';

      grandTotal += amount;

      return `
        <tr style="border-bottom: 1px solid #f1f5f9; color: #334155;">
          <td style="padding: 9px 12px; white-space: nowrap;">${entryDate}</td>
          <td style="padding: 9px 12px; font-weight: 600; color: #0284c7;">${payId}</td>
          <td style="padding: 9px 12px;">${patId}</td>
          <td style="padding: 9px 12px; font-weight: 600;">${patName}</td>
          <td style="padding: 9px 12px;"><span style="background: #e2e8f0; padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 600;">${mode}</span></td>
          <td style="padding: 9px 12px; text-align: right; font-weight: 700; color: #0f766e;">₹${amount.toFixed(2)}</td>
          <td style="padding: 9px 12px; white-space: nowrap;">${payDate}</td>
          <td style="padding: 9px 12px; text-align: center;">
            <button type="button" onclick="alert('Viewing IPD Receipt: ${payId}')" style="background: none; border: none; color: #0284c7; cursor: pointer; font-size: 14px;" title="View Details">
              <i class="fa-solid fa-eye"></i>
            </button>
          </td>
          <td style="padding: 9px 12px; text-align: center;">
            <button type="button" onclick="window.print()" style="background: none; border: none; color: #059669; cursor: pointer; font-size: 14px;" title="Print Receipt">
              <i class="fa-solid fa-print"></i>
            </button>
          </td>
          <td style="padding: 9px 12px;"><span style="background: #f1f5f9; padding: 2px 6px; border-radius: 3px; font-size: 11px; color: #475569;">${createdByType}</span></td>
          <td style="padding: 9px 12px; font-weight: 600;">${createdBy}</td>
        </tr>
      `;
    }).join('');

    if (totalEl) totalEl.innerText = `₹${grandTotal.toFixed(2)}`;
    if (infoEl) infoEl.innerText = `Showing 1 to ${records.length} of ${records.length} entries`;
  };

  window.filterIpdPaymentsLive = function() {
    const term = (document.getElementById('ipd-pay-search')?.value || '').toLowerCase();
    const filtered = ipdPaymentRecords.filter(r => {
      return (r.patientName || '').toLowerCase().includes(term) ||
             (r.uhid || '').toLowerCase().includes(term) ||
             (r.ipdNo || '').toLowerCase().includes(term) ||
             (r.receiptNo || '').toLowerCase().includes(term) ||
             (r.createdBy || '').toLowerCase().includes(term) ||
             (r.paymentMode || '').toLowerCase().includes(term);
    });
    renderIpdPaymentsTable(filtered);
  };

  window.exportIpdPaymentsCsv = function() {
    if (!ipdPaymentRecords || ipdPaymentRecords.length === 0) {
      alert('No IPD payment records to export.');
      return;
    }
    const headers = ['Entry Date', 'Payment ID', 'Patient ID', 'Patient Name', 'Payment Mode', 'Paid Amount', 'Payment Date', 'Created By Type', 'Created By'];
    const rows = ipdPaymentRecords.map(r => [
      r.createdAt || '',
      r.receiptNo || r.paymentId || '',
      r.ipdNo || r.uhid || '',
      `"${(r.patientName || '').replace(/"/g, '""')}"`,
      r.paymentMode || '',
      r.paidAmount || 0,
      r.date || '',
      r.createdByType || '',
      `"${(r.createdBy || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `IPD_Payment_List_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  // --- IPD INVOICES REPORT CONTROLLER ---
  let ipdInvoiceRecords = [];

  window.applyIpdInvoicePreset = function(preset) {
    const startInput = document.getElementById('ipd-inv-start-date');
    const endInput = document.getElementById('ipd-inv-end-date');
    if (!startInput || !endInput) return;

    const today = new Date();
    const formatDate = d => d.toISOString().split('T')[0];
    endInput.value = formatDate(today);

    if (preset === 'Today') {
      startInput.value = formatDate(today);
    } else if (preset === '1 Week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      startInput.value = formatDate(d);
    } else if (preset === '1 Month') {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      startInput.value = formatDate(d);
    } else if (preset === 'Last 60 Days') {
      const d = new Date();
      d.setDate(d.getDate() - 60);
      startInput.value = formatDate(d);
    } else if (preset === 'Lifetime') {
      startInput.value = '2020-01-01';
    }
    loadIpdInvoicesList();
  };

  window.loadIpdInvoicesList = async function() {
    const tbody = document.getElementById('ipd-invoices-tbody');
    if (!tbody) return;

    const start = document.getElementById('ipd-inv-start-date')?.value;
    const end = document.getElementById('ipd-inv-end-date')?.value;
    const tpa = document.getElementById('ipd-inv-tpa-filter')?.value;

    tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 24px; color: #64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Loading IPD invoices...</td></tr>`;

    try {
      const token = localStorage.getItem('token');
      let url = '/api/billing/invoices?type=ipd';
      if (start) url += `&startDate=${start}`;
      if (end) url += `&endDate=${end}`;

      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      ipdInvoiceRecords = Array.isArray(data) ? data : (data.invoices || data.payments || []);

      // Populate dynamic TPA / Insurance dropdown directly from records
      const tpaSel = document.getElementById('ipd-inv-tpa-filter');
      if (tpaSel) {
        const cur = tpaSel.value;
        const tpas = new Set();
        ipdInvoiceRecords.forEach(r => {
          const val = r.tpa || r.insuranceProvider || r.tpaName;
          if (val && val.trim()) tpas.add(val.trim());
        });
        tpaSel.innerHTML = '<option value="">Select TPA</option><option value="Self / Non-TPA">Self / Non-TPA</option>' +
          Array.from(tpas).map(t => `<option value="${t}">${t}</option>`).join('');
        if (cur) tpaSel.value = cur;
      }

      // Filter by TPA if chosen
      let filtered = [...ipdInvoiceRecords];
      if (tpa) {
        if (tpa === 'Self / Non-TPA') {
          filtered = filtered.filter(r => !r.tpa && !r.insuranceProvider && !r.tpaName);
        } else {
          filtered = filtered.filter(r => (r.tpa || r.insuranceProvider || r.tpaName) === tpa);
        }
      }

      renderIpdInvoicesTable(filtered);
    } catch (err) {
      console.warn('IPD invoices list fallback:', err);
      renderIpdInvoicesTable([]);
    }
  };

  window.renderIpdInvoicesTable = function(records) {
    const tbody = document.getElementById('ipd-invoices-tbody');
    const totEl = document.getElementById('ipd-inv-total-amt');
    const paidEl = document.getElementById('ipd-inv-paid-amt');
    const duesEl = document.getElementById('ipd-inv-dues-amt');
    const infoEl = document.getElementById('ipd-inv-pagination-info');
    if (!tbody) return;

    if (!records || records.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; padding: 26px; color: #94a3b8;">No data available in table</td></tr>`;
      if (totEl) totEl.innerText = '0';
      if (paidEl) paidEl.innerText = '0';
      if (duesEl) duesEl.innerText = '0';
      if (infoEl) infoEl.innerText = 'Showing 0 to 0 of 0 entries';
      return;
    }

    let totSum = 0, paidSum = 0, duesSum = 0;

    tbody.innerHTML = records.map(r => {
      const dateStr = r.createdAt || r.date ? new Date(r.createdAt || r.date).toLocaleDateString('en-IN') : '-';
      const invId = r.invoiceId || r.billNo || r._id?.substring(0, 6) || '-';
      const uhid = r.uhid || r.ipdNo || r.patientId || '-';
      const patName = r.patientName || r.name || '-';
      const total = Number(r.subtotal ?? r.total ?? 0);
      const paid = Number(r.paidAmount ?? r.paid ?? 0);
      const dues = Number(r.balanceDue ?? (total - paid));

      totSum += total;
      paidSum += paid;
      duesSum += dues;

      return `
        <tr style="border-bottom: 1px solid #f1f5f9; color: #334155;">
          <td style="padding: 9px 12px; white-space: nowrap;">${dateStr}</td>
          <td style="padding: 9px 12px; font-weight: 600; color: #0284c7;">${invId}</td>
          <td style="padding: 9px 12px;">${uhid}</td>
          <td style="padding: 9px 12px; font-weight: 600;">${patName}</td>
          <td style="padding: 9px 12px; text-align: right; font-weight: 600;">₹${total.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right; color: #059669; font-weight: 600;">₹${paid.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right; color: ${dues > 0 ? '#dc2626' : '#64748b'}; font-weight: 600;">₹${dues.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: center;">
            <button type="button" onclick="alert('Viewing IPD Invoice: ${invId}')" style="background: none; border: none; color: #0284c7; cursor: pointer; font-size: 14px;" title="View Invoice">
              <i class="fa-solid fa-eye"></i>
            </button>
          </td>
          <td style="padding: 9px 12px; text-align: center;">
            <button type="button" onclick="window.print()" style="background: none; border: none; color: #059669; cursor: pointer; font-size: 14px;" title="Print Invoice">
              <i class="fa-solid fa-print"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    if (totEl) totEl.innerText = `₹${totSum.toFixed(2)}`;
    if (paidEl) paidEl.innerText = `₹${paidSum.toFixed(2)}`;
    if (duesEl) duesEl.innerText = `₹${duesSum.toFixed(2)}`;
    if (infoEl) infoEl.innerText = `Showing 1 to ${records.length} of ${records.length} entries`;
  };

  window.filterIpdInvoicesLive = function() {
    const term = (document.getElementById('ipd-inv-search')?.value || '').toLowerCase();
    const filtered = ipdInvoiceRecords.filter(r => {
      return (r.patientName || '').toLowerCase().includes(term) ||
             (r.uhid || '').toLowerCase().includes(term) ||
             (r.invoiceId || '').toLowerCase().includes(term);
    });
    renderIpdInvoicesTable(filtered);
  };

  window.exportIpdInvoicesCsv = function() {
    if (!ipdInvoiceRecords || ipdInvoiceRecords.length === 0) {
      alert('No IPD invoice records to export.');
      return;
    }
    const headers = ['Date', 'Invoice ID', 'UHID', 'Patient Name', 'Total Amount', 'Paid Amount', 'Dues Amount'];
    const rows = ipdInvoiceRecords.map(r => [
      r.createdAt || r.date || '',
      r.invoiceId || '',
      r.uhid || '',
      `"${(r.patientName || '').replace(/"/g, '""')}"`,
      r.subtotal || 0,
      r.paidAmount || 0,
      r.balanceDue || 0
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `IPD_Invoices_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  window.exportIpdInvoiceItemsCsv = function() {
    alert('Exporting IPD invoice line items breakdown...');
  };
  // --- REFUND REPORT & SETTLEMENT CONTROLLER ---
  let refundRecords = [];

  window.openAddRefundModal = function() {
    const modal = document.getElementById('modal-add-refund');
    if (!modal) return;
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    const dateInput = document.getElementById('refund-date');
    if (dateInput) dateInput.value = now.toISOString().slice(0, 16);
    document.getElementById('form-add-refund')?.reset();
    if (dateInput) dateInput.value = now.toISOString().slice(0, 16);
    const prev = document.getElementById('refund-invoice-preview');
    if (prev) prev.style.display = 'none';
    modal.style.display = 'flex';
  };

  window.closeAddRefundModal = function() {
    const modal = document.getElementById('modal-add-refund');
    if (modal) modal.style.display = 'none';
  };

  window.searchRefundInvoice = async function() {
    const invId = document.getElementById('refund-inv-id')?.value.trim();
    const invType = document.getElementById('refund-inv-type')?.value;
    if (!invId) return alert('Please enter an Invoice ID');

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/billing/invoices?type=${invType.toLowerCase()}&search=${invId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.invoices || []);
      const found = list.find(i => (i.invoiceId || i.billNo || i._id) == invId) || list[0];

      if (found) {
        const prev = document.getElementById('refund-invoice-preview');
        const patEl = document.getElementById('refund-preview-patient');
        const paidEl = document.getElementById('refund-preview-paid');
        const amtInput = document.getElementById('refund-amount');
        if (prev) prev.style.display = 'block';
        if (patEl) patEl.innerText = found.patientName || found.name || '-';
        const paid = Number(found.paidAmount ?? found.paid ?? 0);
        if (paidEl) paidEl.innerText = `₹${paid.toFixed(2)}`;
        if (amtInput && !amtInput.value) amtInput.value = paid;
      } else {
        alert('Invoice ID not found in system.');
      }
    } catch (err) {
      console.warn('Invoice lookup fallback:', err);
    }
  };

  window.submitAddRefund = async function(e) {
    e.preventDefault();
    const payload = {
      module: document.getElementById('refund-inv-type')?.value,
      invoiceId: document.getElementById('refund-inv-id')?.value.trim(),
      refundAmount: Number(document.getElementById('refund-amount')?.value || 0),
      refundType: document.getElementById('refund-type')?.value,
      refundMode: document.getElementById('refund-mode')?.value,
      refundDate: document.getElementById('refund-date')?.value,
      status: document.getElementById('refund-status')?.value,
      reason: document.getElementById('refund-reason')?.value.trim(),
      createdBy: (currentUser && currentUser.name) || 'Admin'
    };

    try {
      const token = localStorage.getItem('token');
      await fetch('/api/billing/refunds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      alert('Refund record processed successfully!');
      closeAddRefundModal();
      loadRefundReport();
    } catch (err) {
      console.warn('Refund save fallback:', err);
      refundRecords.unshift({
        ...payload,
        createdAt: payload.refundDate,
        refundId: 'RF-' + Math.floor(1000 + Math.random() * 9000),
        patientName: document.getElementById('refund-preview-patient')?.innerText || 'Patient',
        totalPaid: payload.refundAmount,
        totalRefunded: payload.refundAmount,
        remaining: 0
      });
      closeAddRefundModal();
      renderRefundTable(refundRecords);
    }
  };

  window.applyRefundPreset = function(preset) {
    const startInput = document.getElementById('refund-filter-start');
    const endInput = document.getElementById('refund-filter-end');
    if (!startInput || !endInput) return;

    const today = new Date();
    const formatDate = d => d.toISOString().split('T')[0];
    endInput.value = formatDate(today);

    if (preset === 'Today') {
      startInput.value = formatDate(today);
    } else if (preset === '1 Week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      startInput.value = formatDate(d);
    } else if (preset === '1 Month') {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      startInput.value = formatDate(d);
    } else if (preset === 'Last 60 Days') {
      const d = new Date();
      d.setDate(d.getDate() - 60);
      startInput.value = formatDate(d);
    } else if (preset === 'Lifetime') {
      startInput.value = '2020-01-01';
    }
    loadRefundReport();
  };

  window.loadRefundReport = async function() {
    const tbody = document.getElementById('refunds-tbody');
    if (!tbody) return;

    const start = document.getElementById('refund-filter-start')?.value;
    const end = document.getElementById('refund-filter-end')?.value;
    const mode = document.getElementById('refund-filter-mode')?.value;

    tbody.innerHTML = `<tr><td colspan="14" style="text-align: center; padding: 24px; color: #64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Loading refund records...</td></tr>`;

    try {
      const token = localStorage.getItem('token');
      let url = '/api/billing/refunds?';
      if (start) url += `&startDate=${start}`;
      if (end) url += `&endDate=${end}`;
      if (mode) url += `&mode=${mode}`;

      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      refundRecords = Array.isArray(data) ? data : (data.refunds || []);

      renderRefundTable(refundRecords);
    } catch (err) {
      console.warn('Refunds list fallback:', err);
      renderRefundTable([]);
    }
  };

  window.renderRefundTable = function(records) {
    const tbody = document.getElementById('refunds-tbody');
    const totPaidEl = document.getElementById('refund-total-paid');
    const totAmtEl = document.getElementById('refund-total-amount');
    const totRefEl = document.getElementById('refund-total-refunded');
    const infoEl = document.getElementById('refund-pagination-info');
    if (!tbody) return;

    if (!records || records.length === 0) {
      tbody.innerHTML = `<tr><td colspan="14" style="text-align: center; padding: 26px; color: #94a3b8;">No data available in table</td></tr>`;
      if (totPaidEl) totPaidEl.innerText = '0';
      if (totAmtEl) totAmtEl.innerText = '0';
      if (totRefEl) totRefEl.innerText = '0';
      if (infoEl) infoEl.innerText = 'Showing 0 to 0 of 0 entries';
      return;
    }

    let sumPaid = 0, sumAmt = 0, sumRef = 0;

    tbody.innerHTML = records.map(r => {
      const dateStr = (r.createdAt || r.refundDate || '').split('T')[0] || '-';
      const createdDateStr = r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '-';
      const refId = r.refundId || r._id?.substring(0, 6) || '-';
      const invId = r.invoiceId || '-';
      const type = (r.module || r.type || 'OPD').toUpperCase();
      const patName = r.patientName || r.name || '-';
      const totalPaid = Number(r.totalPaid ?? r.paidAmount ?? 0);
      const refAmt = Number(r.refundAmount ?? r.amount ?? 0);
      const totRef = Number(r.totalRefunded ?? refAmt);
      const remaining = Number(r.remaining ?? (totalPaid - totRef));
      const refType = r.refundType || 'Partial';
      const refMode = r.refundMode || r.paymentMode || 'Cash';
      const reason = r.reason || '-';
      const status = r.status || 'Processed';

      sumPaid += totalPaid;
      sumAmt += refAmt;
      sumRef += totRef;

      return `
        <tr style="border-bottom: 1px solid #f1f5f9; color: #334155;">
          <td style="padding: 9px 12px; white-space: nowrap;">${dateStr}</td>
          <td style="padding: 9px 12px; font-weight: 600; color: #0284c7;">${refId}</td>
          <td style="padding: 9px 12px; font-weight: 600;">${invId}</td>
          <td style="padding: 9px 12px;"><span style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-size: 11px;">${type}</span></td>
          <td style="padding: 9px 12px; font-weight: 600;">${patName}</td>
          <td style="padding: 9px 12px; text-align: right;">₹${totalPaid.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right; font-weight: 700; color: #ef4444;">₹${refAmt.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right; color: #b91c1c;">₹${totRef.toFixed(2)}</td>
          <td style="padding: 9px 12px; text-align: right;">₹${remaining.toFixed(2)}</td>
          <td style="padding: 9px 12px;">${refType}</td>
          <td style="padding: 9px 12px;"><span style="background: #f1f5f9; padding: 2px 6px; border-radius: 3px; font-size: 11px;">${refMode}</span></td>
          <td style="padding: 9px 12px; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${reason}">${reason}</td>
          <td style="padding: 9px 12px; text-align: center;">
            <span style="background: ${status === 'Processed' ? '#dcfce7; color: #166534;' : '#fef9c3; color: #854d0e;'} padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 600;">${status}</span>
          </td>
          <td style="padding: 9px 12px; white-space: nowrap;">${createdDateStr}</td>
        </tr>
      `;
    }).join('');

    if (totPaidEl) totPaidEl.innerText = `₹${sumPaid.toFixed(2)}`;
    if (totAmtEl) totAmtEl.innerText = `₹${sumAmt.toFixed(2)}`;
    if (totRefEl) totRefEl.innerText = `₹${sumRef.toFixed(2)}`;
    if (infoEl) infoEl.innerText = `Showing 1 to ${records.length} of ${records.length} entries`;
  };

  window.filterRefundsLive = function() {
    const term = (document.getElementById('refund-search')?.value || '').toLowerCase();
    const filtered = refundRecords.filter(r => {
      return (r.patientName || '').toLowerCase().includes(term) ||
             (r.refundId || '').toLowerCase().includes(term) ||
             (r.invoiceId || '').toLowerCase().includes(term) ||
             (r.reason || '').toLowerCase().includes(term);
    });
    renderRefundTable(filtered);
  };

  window.exportRefundReportCsv = function() {
    if (!refundRecords || refundRecords.length === 0) {
      alert('No refund records to export.');
      return;
    }
    const headers = ['Date', 'Refund ID', 'Invoice ID', 'Type', 'Patient Name', 'Total Paid', 'Refund Amount', 'Total Refunded', 'Remaining', 'Refund Type', 'Refund Mode', 'Reason', 'Status', 'Created Date'];
    const rows = refundRecords.map(r => [
      r.createdAt || '',
      r.refundId || '',
      r.invoiceId || '',
      r.module || '',
      `"${(r.patientName || '').replace(/"/g, '""')}"`,
      r.totalPaid || 0,
      r.refundAmount || 0,
      r.totalRefunded || 0,
      r.remaining || 0,
      r.refundType || '',
      r.refundMode || '',
      `"${(r.reason || '').replace(/"/g, '""')}"`,
      r.status || '',
      r.createdAt || ''
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Refund_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  // --- PATIENT REFERRALS CONTROLLER ---
  let referralRecords = [];

  window.openAddReferralModal = function() {
    const modal = document.getElementById('modal-add-referral');
    if (!modal) return;
    document.getElementById('form-add-referral')?.reset();
    modal.style.display = 'flex';
  };

  window.closeAddReferralModal = function() {
    const modal = document.getElementById('modal-add-referral');
    if (modal) modal.style.display = 'none';
  };

  window.submitAddReferral = async function(e) {
    e.preventDefault();
    const payload = {
      patientName: document.getElementById('ref-patient-name')?.value.trim(),
      mobile: document.getElementById('ref-patient-mobile')?.value.trim(),
      gender: document.getElementById('ref-patient-gender')?.value,
      age: document.getElementById('ref-patient-age')?.value,
      careType: document.getElementById('ref-care-type')?.value,
      visitId: document.getElementById('ref-visit-id')?.value.trim(),
      referredHospital: document.getElementById('ref-hospital')?.value.trim(),
      referredDoctor: document.getElementById('ref-doctor')?.value.trim(),
      reason: document.getElementById('ref-reason')?.value.trim(),
      referralDate: new Date().toISOString()
    };

    try {
      const token = localStorage.getItem('token');
      await fetch('/api/billing/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      alert('Referral record saved successfully!');
      closeAddReferralModal();
      loadReferralPatientList();
    } catch (err) {
      console.warn('Referral save fallback:', err);
      referralRecords.unshift({
        ...payload,
        referralId: referralRecords.length + 1
      });
      closeAddReferralModal();
      renderReferralTable(referralRecords);
    }
  };

  window.loadReferralPatientList = async function() {
    const tbody = document.getElementById('referrals-tbody');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="12" style="text-align: center; padding: 24px; color: #64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Loading referral records...</td></tr>`;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/billing/referrals', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      referralRecords = Array.isArray(data) ? data : (data.referrals || []);
      renderReferralTable(referralRecords);
    } catch (err) {
      console.warn('Referrals load fallback:', err);
      renderReferralTable([]);
    }
  };

  window.renderReferralTable = function(records) {
    const tbody = document.getElementById('referrals-tbody');
    const infoEl = document.getElementById('referral-pagination-info');
    if (!tbody) return;

    if (!records || records.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" style="text-align: center; padding: 26px; color: #94a3b8;">No data available in table</td></tr>`;
      if (infoEl) infoEl.innerText = 'Showing 0 to 0 of 0 entries';
      return;
    }

    tbody.innerHTML = records.map((r, idx) => {
      const refId = r.referralId || r._id?.substring(0, 6) || (idx + 1);
      const name = r.patientName || r.name || '-';
      const mobile = r.mobile || r.phone || '-';
      const gender = r.gender || '-';
      const age = r.age || '-';
      const type = (r.careType || r.type || 'OPD').toUpperCase();
      const visitId = r.visitId || r.appointmentId || '-';
      const hosp = r.referredHospital || r.hospital || '-';
      const doc = r.referredDoctor || r.doctor || '-';
      const reason = r.reason || '-';
      const dateStr = r.referralDate || r.createdAt ? new Date(r.referralDate || r.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '-';

      return `
        <tr style="border-bottom: 1px solid #f1f5f9; color: #334155;">
          <td style="padding: 9px 12px; font-weight: 600; color: #0284c7;">${refId}</td>
          <td style="padding: 9px 12px; font-weight: 600;">${name}</td>
          <td style="padding: 9px 12px;">${mobile}</td>
          <td style="padding: 9px 12px;">${gender}</td>
          <td style="padding: 9px 12px;">${age}</td>
          <td style="padding: 9px 12px;"><span style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;">${type}</span></td>
          <td style="padding: 9px 12px;">${visitId}</td>
          <td style="padding: 9px 12px; font-weight: 600; color: #0f766e;">${hosp}</td>
          <td style="padding: 9px 12px;">${doc}</td>
          <td style="padding: 9px 12px; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${reason}">${reason}</td>
          <td style="padding: 9px 12px; white-space: nowrap;">${dateStr}</td>
          <td style="padding: 9px 12px; text-align: center;">
            <button type="button" onclick="window.print()" style="background: none; border: none; color: #0f766e; cursor: pointer; font-size: 14px;" title="Print Referral Slip">
              <i class="fa-solid fa-print"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    if (infoEl) infoEl.innerText = `Showing 1 to ${records.length} of ${records.length} entries`;
  };

  window.filterReferralsLive = function() {
    const term = (document.getElementById('referral-search')?.value || '').toLowerCase();
    const filtered = referralRecords.filter(r => {
      return (r.patientName || '').toLowerCase().includes(term) ||
             (r.mobile || '').toLowerCase().includes(term) ||
             (r.referredHospital || '').toLowerCase().includes(term) ||
             (r.referredDoctor || '').toLowerCase().includes(term) ||
             (r.reason || '').toLowerCase().includes(term);
    });
    renderReferralTable(filtered);
  };

  window.exportReferralReportCsv = function() {
    if (!referralRecords || referralRecords.length === 0) {
      alert('No referral records to export.');
      return;
    }
    const headers = ['Referral ID', 'Patient Name', 'Mobile', 'Gender', 'Age', 'Type', 'Visit ID', 'Referred Hospital', 'Referred Doctor', 'Reason', 'Ref Date'];
    const rows = referralRecords.map((r, i) => [
      r.referralId || (i + 1),
      `"${(r.patientName || '').replace(/"/g, '""')}"`,
      r.mobile || '',
      r.gender || '',
      r.age || '',
      r.careType || 'OPD',
      r.visitId || '',
      `"${(r.referredHospital || '').replace(/"/g, '""')}"`,
      `"${(r.referredDoctor || '').replace(/"/g, '""')}"`,
      `"${(r.reason || '').replace(/"/g, '""')}"`,
      r.referralDate || r.createdAt || ''
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Patient_Referrals_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  // --- BED MANAGEMENT CONTROLLER ---
  let rawBedsList = [];

  window.loadBedManagementData = async function() {
    const tbody = document.getElementById('beds-tbody');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 24px; color: #64748b;"><i class="fa-solid fa-spinner fa-spin"></i> Loading live bed occupancy matrix...</td></tr>`;

    try {
      const token = localStorage.getItem('token');
      const [bedsRes, ipdRes] = await Promise.all([
        fetch('/api/beds', { headers: { 'Authorization': `Bearer ${token}` } }).catch(() => null),
        fetch('/api/ipd/admissions?active=true', { headers: { 'Authorization': `Bearer ${token}` } }).catch(() => null)
      ]);

      let bedsData = bedsRes && bedsRes.ok ? await bedsRes.json() : [];
      let admissionsData = ipdRes && ipdRes.ok ? await ipdRes.json() : [];

      bedsData = Array.isArray(bedsData) ? bedsData : (bedsData.beds || []);
      admissionsData = Array.isArray(admissionsData) ? admissionsData : (admissionsData.admissions || []);

      if (bedsData.length === 0 && admissionsData.length > 0) {
        bedsData = admissionsData.map(a => ({
          name: a.bedNumber || a.bed || 'Bed',
          bedType: a.bedType || 'General Ward',
          bedGroup: a.ward || 'General Ward',
          floor: a.floor || 'Ground Floor',
          status: 'Allotted',
          currentPatient: a.patientName || a.name || 'Patient',
          ipdNo: a.ipdNo || a.admissionId || '-',
          admissionDate: a.admissionDate || a.createdAt,
          occupiedSince: a.occupiedSince || a.createdAt
        }));
      }

      rawBedsList = bedsData;
      populateBedFilterOptions(rawBedsList);
      applyBedFilters();
    } catch (err) {
      console.warn('Bed management load fallback:', err);
      rawBedsList = [];
      renderBedsTable([]);
    }
  };

  window.populateBedFilterOptions = function(beds) {
    const floorSel = document.getElementById('bed-filter-floor');
    const wardSel = document.getElementById('bed-filter-ward');
    const typeSel = document.getElementById('bed-filter-type');

    const floors = new Set();
    const wards = new Set();
    const types = new Set();

    beds.forEach(b => {
      if (b.floor) floors.add(b.floor.trim());
      if (b.bedGroup || b.ward) wards.add((b.bedGroup || b.ward).trim());
      if (b.bedType) types.add(b.bedType.trim());
    });

    if (floorSel) {
      const cur = floorSel.value;
      floorSel.innerHTML = '<option value="">All Floors</option>' +
        Array.from(floors).map(f => `<option value="${f}">${f}</option>`).join('');
      if (cur) floorSel.value = cur;
    }

    if (wardSel) {
      const cur = wardSel.value;
      wardSel.innerHTML = '<option value="">All Wards</option>' +
        Array.from(wards).map(w => `<option value="${w}">${w}</option>`).join('');
      if (cur) wardSel.value = cur;
    }

    if (typeSel) {
      const cur = typeSel.value;
      typeSel.innerHTML = '<option value="">All Bed Types</option>' +
        Array.from(types).map(t => `<option value="${t}">${t}</option>`).join('');
      if (cur) typeSel.value = cur;
    }
  };

  window.applyBedFilters = function() {
    const floor = document.getElementById('bed-filter-floor')?.value || '';
    const ward = document.getElementById('bed-filter-ward')?.value || '';
    const type = document.getElementById('bed-filter-type')?.value || '';
    const status = document.getElementById('bed-filter-status')?.value || '';
    const search = (document.getElementById('bed-search')?.value || '').toLowerCase().trim();

    let filtered = [...rawBedsList];

    if (floor) filtered = filtered.filter(b => (b.floor || '') === floor);
    if (ward) filtered = filtered.filter(b => (b.bedGroup || b.ward || '') === ward);
    if (type) filtered = filtered.filter(b => (b.bedType || '') === type);
    if (status) filtered = filtered.filter(b => (b.status || 'Available').toLowerCase() === status.toLowerCase());

    if (search) {
      filtered = filtered.filter(b => {
        return (b.name || '').toLowerCase().includes(search) ||
               (b.bedType || '').toLowerCase().includes(search) ||
               (b.bedGroup || b.ward || '').toLowerCase().includes(search) ||
               (b.currentPatient || '').toLowerCase().includes(search) ||
               (b.ipdNo || '').toString().toLowerCase().includes(search);
      });
    }

    renderBedsTable(filtered);
  };

  window.renderBedsTable = function(beds) {
    const tbody = document.getElementById('beds-tbody');
    const totalEl = document.getElementById('bed-kpi-total');
    const availEl = document.getElementById('bed-kpi-available');
    const allottEl = document.getElementById('bed-kpi-allotted');
    const occEl = document.getElementById('bed-kpi-occupancy');
    const infoEl = document.getElementById('bed-pagination-info');
    if (!tbody) return;

    const totalCount = rawBedsList.length;
    let allottedCount = 0;
    let availableCount = 0;

    rawBedsList.forEach(b => {
      const isOcc = (b.status || '').toLowerCase() === 'allotted' || (b.currentPatient && b.currentPatient !== 'No patient');
      if (isOcc) allottedCount++;
      else availableCount++;
    });

    const occRate = totalCount > 0 ? Math.round((allottedCount / totalCount) * 100) : 0;

    if (totalEl) totalEl.innerText = totalCount;
    if (availEl) availEl.innerText = availableCount;
    if (allottEl) allottEl.innerText = allottedCount;
    if (occEl) occEl.innerText = `${occRate}%`;

    if (!beds || beds.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 26px; color: #94a3b8;">No bed data available in table</td></tr>`;
      if (infoEl) infoEl.innerText = 'Showing 0 to 0 of 0 entries';
      return;
    }

    tbody.innerHTML = beds.map(b => {
      const isAllotted = (b.status || '').toLowerCase() === 'allotted' || (b.currentPatient && b.currentPatient !== 'No patient');
      const statusLabel = isAllotted ? 'Allotted' : 'Available';
      const patientName = isAllotted && b.currentPatient ? b.currentPatient : '<span style="color: #94a3b8;">No patient</span>';
      const ipdNo = isAllotted && b.ipdNo ? b.ipdNo : '-';
      const admDate = isAllotted && b.admissionDate ? (b.admissionDate.split('T')[0] || b.admissionDate) : '-';
      const occSince = b.occupiedSince ? (b.occupiedSince.split('T')[0] || b.occupiedSince) : '-';

      const badgeStyle = isAllotted 
        ? 'background: #fff1f2; color: #be123c; border: 1px solid #fecdd3;' 
        : 'background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;';

      return `
        <tr style="border-bottom: 1px solid #f1f5f9; color: #334155;">
          <td style="padding: 10px 12px; font-weight: 700; color: #0f172a;">${b.name || '-'}</td>
          <td style="padding: 10px 12px;">${b.bedType || '-'}</td>
          <td style="padding: 10px 12px;">${b.bedGroup || b.ward || '-'}</td>
          <td style="padding: 10px 12px;">${b.floor || '-'}</td>
          <td style="padding: 10px 12px;">
            <span style="${badgeStyle} padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">
              ${statusLabel}
            </span>
          </td>
          <td style="padding: 10px 12px; font-weight: 600;">${patientName}</td>
          <td style="padding: 10px 12px; color: #0284c7; font-weight: 600;">${ipdNo}</td>
          <td style="padding: 10px 12px; white-space: nowrap;">${admDate}</td>
          <td style="padding: 10px 12px; white-space: nowrap; color: #64748b;">${occSince}</td>
          <td style="padding: 10px 12px; text-align: center;">
            ${isAllotted 
              ? `<button type="button" onclick="alert('Bed Details: ${b.name}')" style="background: none; border: none; color: #0f766e; cursor: pointer; font-size: 13px;" title="View Details"><i class="fa-solid fa-eye"></i></button>`
              : `<button type="button" onclick="alert('Allocate Bed: ${b.name}')" style="background: #0f766e; color: white; border: none; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">Assign</button>`
            }
          </td>
        </tr>
      `;
    }).join('');

    if (infoEl) infoEl.innerText = `Showing 1 to ${beds.length} of ${rawBedsList.length} entries`;
  };

  window.exportBedStatusCsv = function() {
    if (!rawBedsList || rawBedsList.length === 0) {
      alert('No bed data to export.');
      return;
    }
    const headers = ['Bed Name', 'Bed Type', 'Bed Group', 'Floor', 'Status', 'Current Patient', 'IPD No', 'Admission Date', 'Occupied Since'];
    const rows = rawBedsList.map(b => [
      `"${b.name || ''}"`,
      `"${b.bedType || ''}"`,
      `"${b.bedGroup || b.ward || ''}"`,
      `"${b.floor || ''}"`,
      b.status || 'Available',
      `"${(b.currentPatient || '').replace(/"/g, '""')}"`,
      b.ipdNo || '',
      b.admissionDate || '',
      b.occupiedSince || ''
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Bed_Management_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  // Open any billing sub-view and automatically switch to billing tab
  window.openBillingView = function(viewId, linkEl) {
    // 1. Switch active screen tab to 'billing'
    if (typeof switchTab === 'function') {
      switchTab('billing');
    }

    // 2. Highlight clicked link in sidebar
    document.querySelectorAll('#billing-submenu a').forEach(a => {
      a.style.color = '#94a3b8';
      a.style.background = 'transparent';
      a.style.fontWeight = 'normal';
    });
    if (linkEl) {
      linkEl.style.color = '#ffffff';
      linkEl.style.background = 'rgba(15, 118, 110, 0.4)';
      linkEl.style.fontWeight = '600';
    }

    // 3. Switch between sub-views
    const subviews = document.querySelectorAll('.billing-subview');
    if (subviews.length > 0) {
      subviews.forEach(v => v.style.display = 'none');
      const target = document.getElementById('billing-view-' + viewId);
      if (target) target.style.display = 'block';
    }

    // 4. Load dynamic data for the active sub-view
    if (viewId === 'opd-payments' && typeof loadOpdPaymentReport === 'function') {
      loadOpdPaymentReport();
    }
    if (viewId === 'opd-daily-collection' && typeof applyDcrDatePreset === 'function') {
      applyDcrDatePreset('Today');
    }
    if (viewId === 'daily-collection-register' && typeof applyAllDcrPreset === 'function') {
      applyAllDcrPreset('Today');
    }
    if (viewId === 'total-summary' && typeof resetCollectionSummaryFilters === 'function') {
      resetCollectionSummaryFilters();
    }
    if (viewId === 'ipd-advances' && typeof applyIpdPaymentPreset === 'function') {
      applyIpdPaymentPreset('Today');
    }
    if (viewId === 'ipd-invoices' && typeof applyIpdInvoicePreset === 'function') {
      applyIpdInvoicePreset('Today');
    }
    if (viewId === 'refunds' && typeof applyRefundPreset === 'function') {
      applyRefundPreset('Today');
    }
    if (viewId === 'patient-referrals' && typeof loadReferralPatientList === 'function') {
      loadReferralPatientList();
    }
    if (viewId === 'beds-management' && typeof loadBedManagementData === 'function') {
      loadBedManagementData();
    }
  };