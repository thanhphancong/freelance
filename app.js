// ============================================================
// app.js — Main controller
// ============================================================

const App = {

  async init() {
    // Wire login form
    const form = document.getElementById('login-form');
    form.addEventListener('submit', (e) => this.onLoginSubmit(e));

    // Check existing session
    const session = Auth.current();
    if (session) {
      await this.bootApp(session);
    } else {
      document.getElementById('login-screen').style.display = 'grid';
    }
  },

  async onLoginSubmit(e) {
    e.preventDefault();
    const u = document.getElementById('login-username').value;
    const p = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';

    const res = await Auth.login(u, p);
    if (!res.ok) {
      errEl.textContent = res.msg;
      return;
    }
    await this.bootApp(res.user);
  },

  async bootApp(user) {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app').classList.add('active');

    // User chip
    document.getElementById('user-name').textContent = user.name;
    document.getElementById('user-role').textContent = user.role;

    // Hide admin actions for viewers
    if (user.role !== 'admin') {
      document.querySelectorAll('[data-admin]').forEach(el => el.style.display = 'none');
    }

    // Logout
    document.getElementById('btn-logout').addEventListener('click', () => Auth.logout());

    // Load data
    await Tracker.load();

    // Bind nav
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => this.showPage(btn.dataset.page));
    });

    // Bind tracker controls
    this.bindTrackerControls();

    // Modal close
    document.getElementById('modal-close').addEventListener('click', () => {
      document.getElementById('modal').classList.remove('active');
    });
    document.getElementById('modal').addEventListener('click', (e) => {
      if (e.target.id === 'modal') document.getElementById('modal').classList.remove('active');
    });

    // Initial render
    Tracker.render();
    Tracker.renderRatecard();
    this.showPage('tracker');
  },

  bindTrackerControls() {
    // Year switch
    document.querySelectorAll('#year-buttons button').forEach(btn => {
      btn.addEventListener('click', () => {
        Tracker.currentYear = Number(btn.dataset.year);
        Tracker.sort = { col: null, dir: 'asc' };
        Tracker.render();
      });
    });

    // Search
    document.getElementById('filter-search').addEventListener('input', (e) => {
      Tracker.filters.search = e.target.value;
      Tracker.renderTable();
      // also update count after KPIs (KPIs stay = full year)
    });

    // Filter selects
    ['status', 'holder', 'payment'].forEach(name => {
      const el = document.getElementById('filter-' + name);
      el.addEventListener('change', () => {
        const map = { status: 'status', holder: 'contract_holder', payment: 'payment_status' };
        Tracker.filters[map[name]] = el.value;
        Tracker.renderTable();
      });
    });

    // Reset filters
    document.getElementById('btn-reset-filters').addEventListener('click', () => {
      Tracker.filters = { search: '', status: '', contract_holder: '', payment_status: '' };
      document.getElementById('filter-search').value = '';
      Tracker.render();
    });

    // Sortable headers
    document.querySelectorAll('table.jobs th[data-col]').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (Tracker.sort.col === col) {
          Tracker.sort.dir = Tracker.sort.dir === 'asc' ? 'desc' : 'asc';
        } else {
          Tracker.sort.col = col;
          Tracker.sort.dir = 'desc';
        }
        Tracker.renderTable();
      });
    });

    // Export
    document.getElementById('btn-export').addEventListener('click', () => ExcelIO.exportCurrent());

    // Template
    document.getElementById('btn-template').addEventListener('click', () => ExcelIO.downloadTemplate());

    // Import (admin only)
    const importBtn = document.getElementById('btn-import');
    const importFile = document.getElementById('import-file');
    if (importBtn && importFile) {
      importBtn.addEventListener('click', () => importFile.click());
      importFile.addEventListener('change', async (e) => {
        const f = e.target.files[0];
        if (f) await ExcelIO.importFile(f);
        e.target.value = '';
      });
    }

    // Reset to file
    const resetBtn = document.getElementById('btn-reset-data');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        if (!confirm('Reset về dữ liệu gốc trong data.json? Mọi import local sẽ bị xoá.')) return;
        Tracker.resetToFile();
        await Tracker.load();
        Tracker.render();
        Tracker.renderRatecard();
        showToast('Đã reset về data gốc');
      });
    }
  },

  showPage(name) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    const page = document.getElementById('page-' + name);
    const btn  = document.querySelector(`.nav-btn[data-page="${name}"]`);
    if (page) page.classList.add('active');
    if (btn)  btn.classList.add('active');
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
