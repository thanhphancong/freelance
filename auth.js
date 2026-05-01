// ============================================================
// auth.js — User authentication
// ============================================================
// LƯU Ý: Đây là static site, không có backend thật.
// Password được hash SHA-256 và so sánh client-side.
// Mục tiêu: chặn người ngoài truy cập, không phải security cấp ngân hàng.
// Để đổi user/password: dùng dev tools console chạy:
//   await sha256('your_password_here')
// rồi copy hash vào USERS bên dưới.
// ============================================================

const USERS = [
  // Admin — full quyền (xem, edit, import/export)
  { username: 'thanh',  name: 'Thành',  role: 'admin',
    // password: thanh2026
    hash: '4738ad49e9a111d832189708cb6f8ba0af9078bb1f96772e55c470afe09ab30b' },
  { username: 'quang',  name: 'Quang',  role: 'admin',
    // password: quang2026
    hash: '4007d50ab3d8dd488749f8a86c19e5df6c68ae11ecbc87df8678c6bf9072b041' },

  // Viewer — chỉ xem
  { username: 'team',   name: 'Team',   role: 'viewer',
    // password: dentsu2026
    hash: 'fe376a9ef648150b015554c545b56d4484f7185e98ad3c8f5d9b9d3989e3d508' },
  { username: 'dat',    name: 'Đạt',    role: 'viewer',
    // password: dat2026
    hash: '7ee0a3ff7975a87bd168683006198a95aa18fc9baa559bd3b91c83dd863ec5de' },
  { username: 'tien',   name: 'Anh Tiến', role: 'viewer',
    // password: tien2026
    hash: 'f663dd740dbfc5244e31e499cb80158afb51c628b75e190d73ca8d16b5b384f6' },
];

async function sha256(text) {
  const buf = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
window.sha256 = sha256; // expose for console

const Auth = {
  STORAGE_KEY: 'jt_session',

  current() {
    try {
      const s = sessionStorage.getItem(this.STORAGE_KEY);
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  },

  async login(username, password) {
    const user = USERS.find(u => u.username === username.toLowerCase().trim());
    if (!user) return { ok: false, msg: 'Username không tồn tại' };
    const hash = await sha256(password);
    if (hash !== user.hash) return { ok: false, msg: 'Password không đúng' };
    const session = { username: user.username, name: user.name, role: user.role };
    sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(session));
    return { ok: true, user: session };
  },

  logout() {
    sessionStorage.removeItem(this.STORAGE_KEY);
    location.reload();
  },

  isAdmin() {
    const u = this.current();
    return u && u.role === 'admin';
  },
};

window.Auth = Auth;
