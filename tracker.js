// ============================================================
// tracker.js — Job Tracker page logic
// ============================================================

const Tracker = {
  // state
  rawData: { jobs_2026: [], jobs_2025: [], ratecard: [], sow: [] },
  currentYear: 2026,
  filters: { search: '', status: '', contract_holder: '', payment_status: '' },
  sort: { col: null, dir: 'asc' },

  // ---------- format helpers ----------
  fmtVND(v) {
    if (v == null || v === '') return '—';
    const n = Number(v);
    if (Number.isNaN(n)) return String(v);
    if (n === 0) return '—';
    return n.toLocaleString('vi-VN', { maximumFractionDigits: 0 });
  },

  fmtPct(v) {
    if (v == null || v === '') return '—';
    const n = Number(v);
    if (Number.isNaN(n)) return String(v);
    return (n * 100).toFixed(2).replace(/\.?0+$/, '') + '%';
  },

  fmtCompact(v) {
    if (v == null || v === '') return '—';
    const n = Number(v);
    if (Number.isNaN(n) || n === 0) return '—';
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1).replace(/\.?0+$/, '') + 'M';
    if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(0) + 'K';
    return n.toFixed(0);
  },

  fmtDate(v) {
    if (!v) return '—';
    if (typeof v === 'string' && v.includes('T')) {
      const d = new Date(v);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
      }
    }
    return String(v);
  },

  statusTag(s) {
    if (!s) return '<span class="tag">—</span>';
    const v = String(s).toLowerCase();
    if (v.includes('ongoing'))  return `<span class="tag amber">${s}</span>`;
    if (v.includes('ended') || v.includes('done')) return `<span class="tag">${s}</span>`;
    if (v.includes('cancel'))   return `<span class="tag red">${s}</span>`;
    return `<span class="tag">${s}</span>`;
  },

  paymentTag(s) {
    if (!s) return '<span class="tag">—</span>';
    const v = String(s).toLowerCase();
    if (v.includes('paid in full')) return `<span class="tag green">${s}</span>`;
    if (v.includes('partial'))      return `<span class="tag amber">${s}</span>`;
    if (v.includes('unpaid'))       return `<span class="tag red">${s}</span>`;
    return `<span class="tag">${s}</span>`;
  },

  // ---------- data loading ----------
  async load() {
    // Try localStorage first (in case of import override), then fetch data.json
    const stored = localStorage.getItem('jt_data');
    if (stored) {
      try {
        this.rawData = JSON.parse(stored);
        return;
      } catch { /* fallthrough */ }
    }
    try {
      const res = await fetch('./data.json');
      if (!res.ok) throw new Error('fetch failed');
      this.rawData = await res.json();
    } catch (e) {
      console.warn('Could not load data.json:', e);
      this.rawData = { jobs_2026: [], jobs_2025: [], ratecard: [], sow: [] };
    }
  },

  saveLocal() {
    localStorage.setItem('jt_data', JSON.stringify(this.rawData));
  },

  resetToFile() {
    localStorage.removeItem('jt_data');
  },

  // ---------- filter / sort ----------
  jobs() {
    const key = `jobs_${this.currentYear}`;
    return this.rawData[key] || [];
  },

  filteredJobs() {
    const f = this.filters;
    const q = f.search.toLowerCase().trim();
    let list = this.jobs().filter(j => {
      if (q) {
        const hay = [j.job, j.contract_holder, j.pic, j.note, j.duration]
          .filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (f.status && j.status !== f.status) return false;
      if (f.contract_holder && j.contract_holder !== f.contract_holder) return false;
      if (f.payment_status && j.payment_status !== f.payment_status) return false;
      return true;
    });

    if (this.sort.col) {
      const col = this.sort.col;
      const dir = this.sort.dir === 'asc' ? 1 : -1;
      list = list.slice().sort((a, b) => {
        const va = a[col], vb = b[col];
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        const na = Number(va), nb = Number(vb);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return (na - nb) * dir;
        return String(va).localeCompare(String(vb)) * dir;
      });
    }
    return list;
  },

  // ---------- KPIs ----------
  kpis() {
    const jobs = this.jobs();
    const sum = (key) => jobs.reduce((s, j) => s + (Number(j[key]) || 0), 0);
    const totalBudget   = sum('media_budget');
    const totalFee      = sum('media_fee');
    const totalNet      = sum('net_amount');
    const totalNetNet   = sum('net_net_amount');
    const totalThanh    = sum('thanh_phan');
    const totalQuang    = sum('quang');
    const totalDat      = sum('dat_hoang');
    const totalTien     = sum('anh_tien');

    const paidJobs    = jobs.filter(j => String(j.payment_status||'').toLowerCase().includes('paid in full')).length;
    const unpaidJobs  = jobs.filter(j => String(j.payment_status||'').toLowerCase().includes('unpaid')).length;
    const ongoingJobs = jobs.filter(j => String(j.status||'').toLowerCase().includes('ongoing')).length;

    return {
      jobCount: jobs.length,
      totalBudget, totalFee, totalNet, totalNetNet,
      totalThanh, totalQuang, totalDat, totalTien,
      paidJobs, unpaidJobs, ongoingJobs,
    };
  },

  // ---------- render ----------
  render() {
    this.renderKpis();
    this.renderFilters();
    this.renderTable();
  },

  renderKpis() {
    const k = this.kpis();
    const el = document.getElementById('kpi-strip');
    el.innerHTML = `
      <div class="kpi">
        <div class="kpi-label">Total Jobs</div>
        <div class="kpi-value">${k.jobCount}</div>
        <div class="kpi-sub">${k.ongoingJobs} ongoing · ${k.paidJobs} paid · ${k.unpaidJobs} unpaid</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Media Budget</div>
        <div class="kpi-value">${this.fmtCompact(k.totalBudget)}<span style="font-size:0.65em;color:var(--ink-mute)"> VND</span></div>
        <div class="kpi-sub">${this.fmtVND(k.totalBudget)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Total Fee (gross)</div>
        <div class="kpi-value">${this.fmtCompact(k.totalFee)}<span style="font-size:0.65em;color:var(--ink-mute)"> VND</span></div>
        <div class="kpi-sub">${this.fmtVND(k.totalFee)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Net-Net Amount</div>
        <div class="kpi-value">${this.fmtCompact(k.totalNetNet)}<span style="font-size:0.65em;color:var(--ink-mute)"> VND</span></div>
        <div class="kpi-sub">${this.fmtVND(k.totalNetNet)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Thành's Share</div>
        <div class="kpi-value">${this.fmtCompact(k.totalThanh)}</div>
        <div class="kpi-sub">${this.fmtVND(k.totalThanh)} VND</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Quang's Share</div>
        <div class="kpi-value">${this.fmtCompact(k.totalQuang)}</div>
        <div class="kpi-sub">${this.fmtVND(k.totalQuang)} VND</div>
      </div>
      ${k.totalDat > 0 ? `
      <div class="kpi">
        <div class="kpi-label">Đạt's Share</div>
        <div class="kpi-value">${this.fmtCompact(k.totalDat)}</div>
        <div class="kpi-sub">${this.fmtVND(k.totalDat)} VND</div>
      </div>` : ''}
      ${k.totalTien > 0 ? `
      <div class="kpi">
        <div class="kpi-label">Anh Tiến's Share</div>
        <div class="kpi-value">${this.fmtCompact(k.totalTien)}</div>
        <div class="kpi-sub">${this.fmtVND(k.totalTien)} VND</div>
      </div>` : ''}
    `;
  },

  renderFilters() {
    const jobs = this.jobs();
    const uniq = (key) => [...new Set(jobs.map(j => j[key]).filter(Boolean))].sort();

    const statuses = uniq('status');
    const holders  = uniq('contract_holder');
    const payments = uniq('payment_status');

    const opts = (arr, sel) => '<option value="">All</option>' +
      arr.map(v => `<option value="${this.escAttr(v)}" ${v===sel?'selected':''}>${this.escHtml(v)}</option>`).join('');

    document.getElementById('filter-status').innerHTML = opts(statuses, this.filters.status);
    document.getElementById('filter-holder').innerHTML = opts(holders,  this.filters.contract_holder);
    document.getElementById('filter-payment').innerHTML= opts(payments, this.filters.payment_status);

    // Year buttons
    const yearWrap = document.getElementById('year-buttons');
    if (yearWrap) {
      yearWrap.querySelectorAll('button').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.year) === this.currentYear);
      });
    }
  },

  renderTable() {
    const jobs = this.filteredJobs();
    const tbody = document.getElementById('jobs-tbody');
    document.getElementById('jobs-count').textContent = `${jobs.length} of ${this.jobs().length} jobs`;

    if (jobs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="13"><div class="empty">
        <div class="eyebrow">No results</div>
        <h3>Không tìm thấy job nào khớp</h3>
        <p>Thử bỏ bớt filter hoặc đổi từ khoá tìm kiếm.</p>
      </div></td></tr>`;
      return;
    }

    tbody.innerHTML = jobs.map((j, idx) => `
      <tr data-idx="${idx}" style="cursor:pointer">
        <td class="job-name wrap">${this.escHtml(j.job || '')}</td>
        <td>${this.escHtml(j.duration || '—')}</td>
        <td>${this.statusTag(j.status)}</td>
        <td class="num">${this.fmtVND(j.media_budget)}</td>
        <td class="num">${this.fmtPct(j.media_fee_pct)}</td>
        <td class="num">${this.fmtVND(j.media_fee)}</td>
        <td>${this.escHtml(j.contract_holder || '—')}</td>
        <td>${this.paymentTag(j.payment_status)}</td>
        <td class="num">${this.fmtVND(j.net_net_amount)}</td>
        <td class="num">${this.fmtVND(j.thanh_phan)}</td>
        <td class="num">${this.fmtVND(j.quang)}</td>
        <td class="num">${this.fmtVND(j.dat_hoang)}</td>
        <td class="num">${this.fmtVND(j.anh_tien)}</td>
      </tr>
    `).join('');

    // Update sort indicators
    document.querySelectorAll('table.jobs th').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (th.dataset.col === this.sort.col) {
        th.classList.add(this.sort.dir === 'asc' ? 'sort-asc' : 'sort-desc');
      }
    });

    // Row click -> detail modal
    tbody.querySelectorAll('tr[data-idx]').forEach(tr => {
      tr.addEventListener('click', () => {
        const idx = Number(tr.dataset.idx);
        this.showDetail(jobs[idx]);
      });
    });
  },

  showDetail(j) {
    const M = (label, val, isNum=false) => `
      <dt>${label}</dt>
      <dd${isNum?' class="num"':''}>${val}</dd>
    `;
    const body = `
      <div class="eyebrow">Job · ${this.currentYear}</div>
      <h2 class="serif" style="margin:0.25rem 0 1.5rem;">${this.escHtml(j.job || '')}</h2>
      <dl class="detail-grid">
        ${M('Duration', this.escHtml(j.duration || '—'))}
        ${M('Status', this.statusTag(j.status))}
        ${M('Contract Holder', this.escHtml(j.contract_holder || '—'))}
        ${M('Payment Status', this.paymentTag(j.payment_status))}
        ${M('Payment Terms', this.escHtml(j.payment_terms || '—'))}
        ${j.payment_deadline ? M('Payment Deadline', this.fmtDate(j.payment_deadline)) : ''}
        ${j.end_date ? M('End Date', this.fmtDate(j.end_date)) : ''}
        ${M('PIC', this.escHtml(j.pic || '—'))}
        ${M('Media Budget', this.fmtVND(j.media_budget) + ' VND', true)}
        ${M('Media Fee %', this.fmtPct(j.media_fee_pct), true)}
        ${M('Media Fee', this.fmtVND(j.media_fee) + ' VND', true)}
        ${M('PIT (10%)', this.fmtVND(j.pit) + ' VND', true)}
        ${M('Net Amount', this.fmtVND(j.net_amount) + ' VND', true)}
        ${M('Tax Reserve (15%)', this.fmtVND(j.tax_reserve) + ' VND', true)}
        ${M('Net-Net Amount', '<strong>' + this.fmtVND(j.net_net_amount) + ' VND</strong>', true)}
        ${j.thanh_phan ? M('Thành', this.fmtVND(j.thanh_phan) + ' VND', true) : ''}
        ${j.quang     ? M('Quang', this.fmtVND(j.quang) + ' VND', true) : ''}
        ${j.dat_hoang ? M('Đạt', this.fmtVND(j.dat_hoang) + ' VND', true) : ''}
        ${j.anh_tien  ? M('Anh Tiến', this.fmtVND(j.anh_tien) + ' VND', true) : ''}
        ${j.note ? M('Note', this.escHtml(j.note)) : ''}
      </dl>
    `;
    document.getElementById('modal-body').innerHTML = body;
    document.getElementById('modal').classList.add('active');
  },

  // ---------- Ratecard ----------
  renderRatecard() {
    const wrap = document.getElementById('rc-grid');
    if (!wrap) return;
    const rc = this.rawData.ratecard || [];

    if (rc.length === 0) {
      wrap.innerHTML = `<div class="empty"><h3>Chưa có ratecard</h3></div>`;
    } else {
      wrap.innerHTML = rc.map(r => `
        <article class="rc-card">
          <div class="eyebrow">Service</div>
          <h3>${this.escHtml(r.service || '')}</h3>
          <div class="rc-section">
            <div class="rc-section-label">Scope of Work</div>
            <div class="rc-section-content">${this.escHtml(r.scope || '—')}</div>
          </div>
          <div class="rc-section">
            <div class="rc-section-label">Media Fee</div>
            <div class="rc-section-content">${this.escHtml(r.media_fee || '—')}</div>
          </div>
          <div class="rc-section">
            <div class="rc-section-label">Deliverables</div>
            <div class="rc-section-content">${this.escHtml(r.deliverables || '—')}</div>
          </div>
        </article>
      `).join('');
    }

    // SOW table
    const sowBody = document.getElementById('sow-tbody');
    if (sowBody) {
      const sow = this.rawData.sow || [];
      // The SOW data has merged-cell-like structure; render as-is
      sowBody.innerHTML = sow.map(r => `
        <tr>
          <td class="phase">${this.escHtml(r.phase || '')}</td>
          <td class="type">${this.escHtml(r.type || '')}</td>
          <td class="sow-content">${this.escHtml(r.dat || '')}</td>
          <td class="sow-content">${this.escHtml(r.thanh || '')}</td>
          <td class="sow-content">${this.escHtml(r.quang || '')}</td>
          <td class="sow-content" style="color:var(--ink-mute);font-size:0.78rem">${this.escHtml(r.note || '')}</td>
        </tr>
      `).join('');
    }
  },

  // ---------- helpers ----------
  escHtml(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  },
  escAttr(s) {
    return this.escHtml(s).replace(/"/g, '&quot;');
  },
};

window.Tracker = Tracker;
