// ============================================================
// excel.js — Import/Export Excel
// ============================================================

const ExcelIO = {

  // Headers cho template — phải khớp với schema trong tracker.js
  HEADERS_JOBS: [
    'Duration', 'Jobs', 'Status', 'Media Budget', '% Media Fee', 'Media Fee', 'PIT (10%)',
    'Contract Holder', 'Payment Terms', 'Payment Status', 'Note Payment',
    'Payment Deadline', 'End Date', 'PIC',
    'Paid Amount', 'Remaining', 'Net Amount', 'Reserve 15% for tax', 'Net Net Amount',
    'Thanh Phan', 'Dat Hoang', 'Quang', 'Anh Tien', 'Note'
  ],

  KEYS_JOBS: [
    'duration', 'job', 'status', 'media_budget', 'media_fee_pct', 'media_fee', 'pit',
    'contract_holder', 'payment_terms', 'payment_status', 'note_payment',
    'payment_deadline', 'end_date', 'pic',
    'paid_amount', 'remaining', 'net_amount', 'tax_reserve', 'net_net_amount',
    'thanh_phan', 'dat_hoang', 'quang', 'anh_tien', 'note'
  ],

  // ---------- EXPORT ----------
  exportCurrent() {
    const wb = XLSX.utils.book_new();

    // Sheet 2026
    const sheet2026 = this._jobsToSheet(Tracker.rawData.jobs_2026 || []);
    XLSX.utils.book_append_sheet(wb, sheet2026, '2026');

    // Sheet 2025
    const sheet2025 = this._jobsToSheet(Tracker.rawData.jobs_2025 || []);
    XLSX.utils.book_append_sheet(wb, sheet2025, '2025');

    // Ratecard
    const rcRows = (Tracker.rawData.ratecard || []).map(r => ({
      'Service': r.service || '',
      'Scope of Work': r.scope || '',
      'Media Fee': r.media_fee || '',
      'Deliverables': r.deliverables || '',
    }));
    const wsRC = XLSX.utils.json_to_sheet(rcRows);
    XLSX.utils.book_append_sheet(wb, wsRC, 'Ratecard');

    // SOW
    const sowRows = (Tracker.rawData.sow || []).map(r => ({
      'Phase': r.phase || '', 'Type': r.type || '',
      'Đạt': r.dat || '', 'Thành': r.thanh || '', 'Quang': r.quang || '',
      'Note': r.note || '',
    }));
    const wsSow = XLSX.utils.json_to_sheet(sowRows);
    XLSX.utils.book_append_sheet(wb, wsSow, 'SOW');

    const stamp = new Date().toISOString().slice(0,10);
    XLSX.writeFile(wb, `Job_Tracker_export_${stamp}.xlsx`);
    showToast('Đã export file Excel');
  },

  _jobsToSheet(jobs) {
    const rows = [this.HEADERS_JOBS];
    jobs.forEach(j => {
      rows.push(this.KEYS_JOBS.map(k => j[k] ?? ''));
    });
    return XLSX.utils.aoa_to_sheet(rows);
  },

  // ---------- TEMPLATE ----------
  downloadTemplate() {
    const wb = XLSX.utils.book_new();

    // Helper: build a sheet with header + one example row
    const buildJobSheet = (year) => {
      const example = year === 2026
        ? ["Jan'26", "Example Job Name", "Ongoing", 1000000000, 0.04, 40000000, 4000000,
           "Thành", "60 days after the campaign ends.", "Unpaid", "", "", "",
           "Thành/ Quang", "", "", 40000000, 6000000, 34000000,
           17000000, "", 17000000, "", "Optional note"]
        : ["Jan'25", "Example Job Name", "Ended", 500000000, 0.05, 25000000, 2500000,
           "Thành", "60 days after the campaign ends.", "Paid in Full", "Done", "2025-03-15", "2025-01-20",
           "Thành/ Quang", "", "", 25000000, 3750000, 21250000,
           10625000, "", 10625000, "", ""];
      const rows = [this.HEADERS_JOBS, example];
      const ws = XLSX.utils.aoa_to_sheet(rows);
      // Column widths
      ws['!cols'] = this.HEADERS_JOBS.map(h => ({ wch: Math.max(12, Math.min(28, h.length + 4)) }));
      return ws;
    };

    XLSX.utils.book_append_sheet(wb, buildJobSheet(2026), '2026');
    XLSX.utils.book_append_sheet(wb, buildJobSheet(2025), '2025');

    // Ratecard template
    const rcRows = [
      ['Service', 'Scope of Work', 'Media Fee', 'Deliverables'],
      ['Campaign Execution',
       '- Detailed media plan\n- Campaign setup\n- Reporting',
       '- Budget > 1Bio VND: 4% of net media cost\n- Budget > 500M VND: 4.5% of net media cost\n- Budget ≤ 500M VND: 5% of net media cost',
       '- 1 detailed media plan per campaign\n- Campaign setup\n- Weekly + EOC report'],
    ];
    const wsRC = XLSX.utils.aoa_to_sheet(rcRows);
    wsRC['!cols'] = [{wch:24},{wch:40},{wch:50},{wch:50}];
    XLSX.utils.book_append_sheet(wb, wsRC, 'Ratecard');

    // SOW template
    const sowRows = [
      ['Phase', 'Type', 'Đạt', 'Thành', 'Quang', 'Note'],
      ['Proposal', '%', '20-40%', '40-60%', '10-20%', 'depend on actual scope'],
      ['Proposal', 'SOW', '- Consult on approach\n- Support slides\n- Q&A',
       '- Main PIC\n- Present', '- Optional support', ''],
      ['Execution', '%', '10-20%', '45-50%', '35-45%', 'depend on actual scope'],
      ['Execution', 'SOW', '- Consulting\n- AM 5%\n- Reporting',
       '- Media plan 100%\n- AM 90%\n- Setup 25%',
       '- Setup 70%\n- Weekly 80%\n- EOC 65%', ''],
    ];
    const wsSow = XLSX.utils.aoa_to_sheet(sowRows);
    wsSow['!cols'] = [{wch:14},{wch:10},{wch:35},{wch:35},{wch:35},{wch:25}];
    XLSX.utils.book_append_sheet(wb, wsSow, 'SOW');

    // Instructions sheet
    const instr = [
      ['JOB TRACKER — TEMPLATE INSTRUCTIONS'],
      [],
      ['How to use:'],
      ['1. Fill data into sheet "2026" or "2025" following the column headers.'],
      ['2. Each row = one job.'],
      ['3. Money columns: enter raw numbers (no commas, no "VND"). E.g. 800000000.'],
      ['4. Percentage columns ("% Media Fee"): enter as decimal. E.g. 0.04 = 4%.'],
      ['5. Date columns: YYYY-MM-DD format preferred.'],
      ['6. Save the file, then in the web app go to "Import" and select this file.'],
      [],
      ['Column reference:'],
      ['  Duration         — Period code, e.g. "Jan\'26"'],
      ['  Jobs             — Job name (REQUIRED)'],
      ['  Status           — Ongoing / Ended / Cancelled'],
      ['  Media Budget     — Raw VND number'],
      ['  % Media Fee      — Decimal: 0.04 = 4%'],
      ['  Media Fee        — Raw VND number'],
      ['  PIT (10%)        — Personal Income Tax, raw number'],
      ['  Contract Holder  — Thành / Quang / etc'],
      ['  Payment Status   — Unpaid / Paid in Full / Partial'],
      ['  Net Net Amount   — Final amount after all deductions'],
      ['  Thanh Phan, Dat Hoang, Quang, Anh Tien — Share split per person'],
      [],
      ['Need help: contact admin (Thành / Quang).'],
    ];
    const wsInstr = XLSX.utils.aoa_to_sheet(instr);
    wsInstr['!cols'] = [{wch:90}];
    XLSX.utils.book_append_sheet(wb, wsInstr, 'README');

    XLSX.writeFile(wb, 'Job_Tracker_TEMPLATE.xlsx');
    showToast('Đã download template');
  },

  // ---------- IMPORT ----------
  async importFile(file) {
    if (!Auth.isAdmin()) {
      showToast('Chỉ admin được import');
      return;
    }

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });

      const result = {
        jobs_2026: this._sheetToJobs(wb.Sheets['2026']),
        jobs_2025: this._sheetToJobs(wb.Sheets['2025']),
        ratecard: this._sheetToRatecard(wb.Sheets['Ratecard']),
        sow: this._sheetToSow(wb.Sheets['SOW']),
      };

      // Confirm
      const msg = `Import sẽ thay thế toàn bộ data hiện tại:\n\n` +
        `  • 2026: ${result.jobs_2026.length} jobs\n` +
        `  • 2025: ${result.jobs_2025.length} jobs\n` +
        `  • Ratecard: ${result.ratecard.length} entries\n` +
        `  • SOW: ${result.sow.length} entries\n\n` +
        `Tiếp tục?`;
      if (!confirm(msg)) return;

      Tracker.rawData = result;
      Tracker.saveLocal();
      Tracker.render();
      Tracker.renderRatecard();
      showToast(`Imported · ${result.jobs_2026.length + result.jobs_2025.length} jobs`);
    } catch (e) {
      console.error(e);
      alert('Không đọc được file Excel: ' + e.message);
    }
  },

  _sheetToJobs(sheet) {
    if (!sheet) return [];
    const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: true });
    if (!aoa.length) return [];

    // Find header row — match "Jobs" column
    let headerRow = -1;
    for (let i = 0; i < Math.min(5, aoa.length); i++) {
      if (aoa[i].some(c => String(c||'').toLowerCase().trim() === 'jobs')) {
        headerRow = i;
        break;
      }
    }
    if (headerRow === -1) return [];

    const headers = aoa[headerRow].map(h => this._normalizeHeader(h));

    // Build mapping: header text -> job key
    const headerMap = {
      'duration':'duration', 'jobs':'job', 'status':'status',
      'media budget':'media_budget',
      '% media fee':'media_fee_pct', 'percent media fee':'media_fee_pct', 'media fee %':'media_fee_pct',
      'media fee':'media_fee',
      'pit':'pit', 'pit (10%)':'pit', 'pit 10%':'pit',
      'contract holder':'contract_holder',
      'payment terms':'payment_terms', 'payment status':'payment_status',
      'note payment':'note_payment',
      'payment deadline':'payment_deadline',
      'end date':'end_date',
      'pic':'pic',
      'paid amount':'paid_amount', 'remaining':'remaining',
      'net amount':'net_amount',
      'reserve 15% for tax':'tax_reserve', 'tax reserve':'tax_reserve',
      'net net amount':'net_net_amount',
      'thanh phan':'thanh_phan', 'thành phan':'thanh_phan',
      'dat hoang':'dat_hoang', 'đạt hoang':'dat_hoang',
      'quang':'quang',
      'anh tien':'anh_tien', 'anh tiến':'anh_tien',
      'note':'note',
    };

    const colKeys = headers.map(h => headerMap[h] || null);

    const out = [];
    for (let r = headerRow + 1; r < aoa.length; r++) {
      const row = aoa[r];
      if (!row || row.every(c => c == null || c === '')) continue;

      const obj = {};
      colKeys.forEach((k, i) => {
        if (k) obj[k] = this._normalizeValue(row[i]);
      });
      // Skip if no job name or it's a Total row
      if (!obj.job || String(obj.job).trim().toLowerCase() === 'total') continue;
      out.push(obj);
    }
    return out;
  },

  _sheetToRatecard(sheet) {
    if (!sheet) return [];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true });
    return rows.map(r => ({
      service: r['Service'] || r['service'] || '',
      scope: r['Scope of Work'] || r['Scope'] || '',
      media_fee: r['Media Fee'] || '',
      deliverables: r['Deliverables'] || '',
    })).filter(r => r.service);
  },

  _sheetToSow(sheet) {
    if (!sheet) return [];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true });
    return rows.map(r => ({
      phase: r['Phase'] || '',
      type:  r['Type'] || '',
      dat:   r['Đạt'] || r['Dat'] || '',
      thanh: r['Thành'] || r['Thanh'] || '',
      quang: r['Quang'] || '',
      note:  r['Note'] || '',
    })).filter(r => r.phase || r.type || r.dat || r.thanh || r.quang);
  },

  _normalizeHeader(h) {
    if (h == null) return '';
    return String(h).toLowerCase().trim().replace(/\s+/g, ' ');
  },

  _normalizeValue(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date) return v.toISOString();
    return v;
  },
};

window.ExcelIO = ExcelIO;

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2400);
}
window.showToast = showToast;
