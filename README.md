# Job Tracker — Thành × Quang

Static web app để track jobs, fees, commissions theo từng năm. Đi kèm trang Ratecard / SOW để team align scope.

## Tech stack

- HTML/CSS/JS thuần (không build, không framework)
- [SheetJS (xlsx)](https://sheetjs.com/) qua CDN — xử lý import/export Excel
- Web Crypto API — hash password client-side
- Deploy: **GitHub Pages**

## Cấu trúc

```
job-tracker/
├── index.html          ← entry point
├── data.json           ← dữ liệu (jobs 2026, 2025, ratecard, SOW)
├── css/style.css
├── js/
│   ├── auth.js         ← user/password (đổi ở đây)
│   ├── tracker.js      ← KPIs, filter, sort, render table
│   ├── excel.js        ← import/export, template download
│   └── app.js          ← main controller
├── README.md
└── (template Excel được generate trong app — bấm nút "Template")
```

---

## 1. Deploy lên GitHub Pages

### Bước 1 — Tạo repo

```bash
cd job-tracker
git init
git add .
git commit -m "init"
git branch -M main
git remote add origin https://github.com/<your-username>/job-tracker.git
git push -u origin main
```

### Bước 2 — Bật Pages

1. Vào repo trên GitHub → **Settings** → **Pages**
2. **Source**: chọn **Deploy from a branch**
3. **Branch**: `main` / `/(root)` → **Save**
4. Đợi 1-2 phút, GitHub sẽ trả URL: `https://<username>.github.io/job-tracker/`

### Bước 3 — (Optional) Set repo private

Vì data có chứa số tiền internal, nên để **repo private**. GitHub Pages cho repo private chỉ available với plan **GitHub Pro** ($4/tháng/user) hoặc **Enterprise**. Nếu repo public thì mọi người vào URL đều xem được data → cần đổi password mặc định ngay.

> **Lưu ý quan trọng**: Static site không có security thật. Hash password chỉ ngăn người vô tình mở URL, KHÔNG ngăn được người có kỹ năng dev tools đọc `data.json` trực tiếp. Nếu repo public, bất kỳ ai biết URL `<username>.github.io/job-tracker/data.json` đều xem được toàn bộ data. **Hãy để repo private**.

---

## 2. Đổi password / thêm user

Mở `js/auth.js`. Để generate hash mới, mở web đã deploy → F12 (DevTools) → Console:

```javascript
await sha256('your_new_password_here')
// → trả về chuỗi 64 ký tự, copy vào field `hash` trong USERS
```

Hoặc dùng Python:

```python
import hashlib
print(hashlib.sha256('your_new_password'.encode()).hexdigest())
```

### Thêm user mới

Edit `js/auth.js`, thêm vào array `USERS`:

```javascript
{ username: 'newuser', name: 'Tên Hiển Thị', role: 'viewer',
  hash: '...64 ký tự sha256...' },
```

Roles:
- `admin` — có quyền Import file Excel để update data
- `viewer` — chỉ xem, không import được

Sau khi edit, commit + push lên GitHub:

```bash
git add js/auth.js
git commit -m "update users"
git push
```

GitHub Pages sẽ auto-rebuild trong ~1 phút.

---

## 3. Cập nhật data

### Cách 1: Dùng template Excel

1. Mở web app, bấm **⬇ Template** → download `Job_Tracker_TEMPLATE.xlsx`
2. Mở file Excel, fill data vào 4 sheet:
   - `2026` — jobs năm 2026
   - `2025` — jobs năm 2025
   - `Ratecard` — bảng giá
   - `SOW` — phân chia scope
3. Save file
4. Đăng nhập với account **admin** → bấm **⬆ Import** → chọn file vừa save
5. Web sẽ confirm số lượng job → bấm OK
6. Data mới lưu trong **localStorage** của browser hiện tại (tức là chỉ bạn thấy)

### Cách 2: Cập nhật cho cả team (recommended)

Nếu muốn cả team đều thấy data mới, cần update file `data.json` trong repo. Có 3 cách:

**Cách 2A — Dùng Python script (nhanh nhất):**

```bash
# 1. Edit Excel file của bạn (hoặc dùng template đã download)
# 2. Chạy script
python3 scripts/excel_to_json.py path/to/your_file.xlsx
# 3. data.json đã được overwrite. Push lên Git:
git add data.json
git commit -m "update jobs Q1 2026"
git push
```

**Cách 2B — Qua web app:**

1. Sau khi import xong (cách 1), vào DevTools console (F12), gõ:
   ```javascript
   copy(JSON.stringify(Tracker.rawData, null, 2))
   ```
2. Dán nội dung vào file `data.json`, save và push.

**Cách 2C — Export lại file Excel:**

1. Trong web bấm **⬇ Export** → save vào folder repo
2. Chạy `python3 scripts/excel_to_json.py exported_file.xlsx`
3. Push.

### Reset về data gốc

Trong web app, bấm **↺ Reset** để xoá localStorage và load lại `data.json` từ server.

---

## 4. Format data

### Jobs (sheet `2026` / `2025`)

| Cột               | Format                                   | Ví dụ              |
|-------------------|------------------------------------------|--------------------|
| Duration          | Text                                     | `Jan'26`           |
| Jobs              | Text **(REQUIRED)**                      | `Saforelle 2026`   |
| Status            | `Ongoing` / `Ended` / `Cancelled`        | `Ongoing`          |
| Media Budget      | Số nguyên, không dấu phẩy                | `800000000`        |
| % Media Fee       | Decimal (0.04 = 4%)                      | `0.04`             |
| Media Fee         | Số nguyên                                | `32000000`         |
| PIT (10%)         | Số nguyên                                | `3200000`          |
| Contract Holder   | `Thành` / `Quang`                        | `Thành`            |
| Payment Status    | `Unpaid` / `Paid in Full` / `Partial`    | `Unpaid`           |
| Net Net Amount    | Số nguyên                                | `27200000`         |
| Thanh Phan        | Số nguyên (phần của Thành)               | `13600000`         |
| Quang             | Số nguyên (phần của Quang)               | `13600000`         |

### Ratecard

| Cột           | Mô tả                                              |
|---------------|----------------------------------------------------|
| Service       | Tên dịch vụ (e.g. `Campaign Execution`)           |
| Scope of Work | Mô tả scope (xuống dòng OK)                       |
| Media Fee     | Bảng giá theo budget tier                         |
| Deliverables  | Danh sách deliverables                            |

### SOW

| Cột     | Mô tả                                                         |
|---------|---------------------------------------------------------------|
| Phase   | `Proposal` / `Execution` (chỉ row đầu mỗi phase)              |
| Type    | `%` (ratio) hoặc `SOW` (mô tả công việc)                      |
| Đạt     | Tỷ lệ hoặc scope của Đạt                                       |
| Thành   | Tỷ lệ hoặc scope của Thành                                    |
| Quang   | Tỷ lệ hoặc scope của Quang                                    |
| Note    | Ghi chú thêm                                                  |

---

## 5. FAQ

**Q: Tại sao login mà password lưu trong code?**
Static site không có server để verify password. Cách này hash password để file source code không lộ password thô, nhưng bất kỳ ai clone repo đều xem được hash. Mức độ bảo mật: chặn người ngoài random click URL, không chặn được hacker.

**Q: Làm sao để có security thật?**
Cần migrate sang Next.js + Supabase / Firebase Auth, hoặc dùng Cloudflare Access trước GitHub Pages. Nhưng phức tạp hơn nhiều — với usecase nội bộ team agency thì static + private repo là đủ.

**Q: Multiple admin import cùng lúc thì sao?**
Mỗi admin import → data lưu trong **localStorage browser của họ** (không sync lên server). Để cả team cùng thấy data mới, admin phải push file `data.json` mới lên GitHub. Workflow đề xuất: chỉ 1 người (e.g. Thành) làm "single source of truth", các admin khác xem qua web.

**Q: Có thể track chi tiết hơn không (timeline, history)?**
Hiện tại app này read-only cho data từ Excel. Để có history, edit inline, comment... cần backend thật. Nếu cần, mình có thể migrate sang Next.js + Supabase.

---

## 6. Local development

Mở terminal trong folder `job-tracker/`, chạy:

```bash
# Python
python3 -m http.server 8000

# Hoặc Node
npx serve .
```

Mở `http://localhost:8000`. **Quan trọng**: phải mở qua HTTP server, không double-click `index.html` — vì `fetch('./data.json')` cần CORS.

---

## License

Internal tool — Thành × Quang.
