#!/usr/bin/env python3
"""
excel_to_json.py — Convert Job Tracker Excel file → data.json

Usage:
    python3 scripts/excel_to_json.py path/to/Job_Tracker.xlsx

Sẽ overwrite file ./data.json trong root project.

Yêu cầu:
    pip install openpyxl
"""

import sys
import json
from pathlib import Path

try:
    from openpyxl import load_workbook
except ImportError:
    print("Cần cài openpyxl: pip install openpyxl")
    sys.exit(1)


def safe(v):
    if v is None:
        return None
    if hasattr(v, 'isoformat'):
        return v.isoformat()
    return v


# Mapping header (lowercase) → key trong JSON
HEADER_MAP = {
    'duration': 'duration',
    'jobs': 'job',
    'status': 'status',
    'media budget': 'media_budget',
    '% media fee': 'media_fee_pct',
    'media fee': 'media_fee',
    'pit': 'pit',
    'pit (10%)': 'pit',
    'contract holder': 'contract_holder',
    'payment terms': 'payment_terms',
    'payment status': 'payment_status',
    'note payment': 'note_payment',
    'payment deadline': 'payment_deadline',
    'end date': 'end_date',
    'pic': 'pic',
    'paid amount': 'paid_amount',
    'remaining': 'remaining',
    'net amount': 'net_amount',
    'reserve 15% for tax': 'tax_reserve',
    'tax reserve': 'tax_reserve',
    'net net amount': 'net_net_amount',
    'thanh phan': 'thanh_phan',
    'dat hoang': 'dat_hoang',
    'quang': 'quang',
    'anh tien': 'anh_tien',
    'anh tiến': 'anh_tien',
    'note': 'note',
}


def find_header_row(ws, marker='jobs'):
    """Find row index containing the 'Jobs' header."""
    for i, row in enumerate(ws.iter_rows(min_row=1, max_row=10, values_only=True), start=1):
        for cell in row:
            if cell and str(cell).strip().lower() == marker:
                return i
    return None


def extract_jobs(ws, year):
    if not ws:
        return []
    header_row = find_header_row(ws)
    if not header_row:
        return []

    headers = [str(c.value).strip().lower() if c.value else '' for c in ws[header_row]]
    col_keys = [HEADER_MAP.get(h) for h in headers]

    jobs = []
    for row in ws.iter_rows(min_row=header_row + 1, values_only=True):
        if not any(row):
            continue
        obj = {'year': year}
        for idx, key in enumerate(col_keys):
            if key and idx < len(row):
                obj[key] = safe(row[idx])
        if not obj.get('job') or str(obj.get('job', '')).strip().lower() == 'total':
            continue
        jobs.append(obj)
    return jobs


def extract_ratecard(ws):
    if not ws:
        return []
    out = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not any(row):
            continue
        # Skip header row
        if row[0] and str(row[0]).strip().lower() == 'service':
            continue
        # Heuristic: first non-empty col is service name
        if not row[0] and not row[1]:
            continue
        # Try col-A or col-B as service
        service = row[0] or row[1]
        if not service:
            continue
        # Indices may shift if column A is empty (Excel may have leading empty col)
        # Use named approach via header-based mapping instead:
        pass

    # Cleaner approach: use header
    headers = [str(c.value).strip().lower() if c.value else '' for c in ws[2]]
    rows = list(ws.iter_rows(min_row=3, values_only=True))
    for row in rows:
        if not any(row):
            continue
        d = {}
        for h, v in zip(headers, row):
            d[h] = v
        service = d.get('service')
        if not service:
            continue
        out.append({
            'service': safe(service),
            'scope': safe(d.get('scope of work')),
            'media_fee': safe(d.get('media fee')),
            'deliverables': safe(d.get('deliverables')),
        })
    return out


def extract_sow(ws):
    if not ws:
        return []
    headers = [str(c.value).strip().lower() if c.value else '' for c in ws[2]]
    out = []
    for row in ws.iter_rows(min_row=3, values_only=True):
        if not any(row):
            continue
        d = {h: v for h, v in zip(headers, row)}
        out.append({
            'phase': safe(d.get('phase')),
            'type': safe(d.get('type')),
            'dat': safe(d.get('đạt') or d.get('dat')),
            'thanh': safe(d.get('thành') or d.get('thanh')),
            'quang': safe(d.get('quang')),
            'note': safe(d.get('note')),
        })
    return out


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/excel_to_json.py path/to/file.xlsx")
        sys.exit(1)

    src = Path(sys.argv[1])
    if not src.exists():
        print(f"File không tồn tại: {src}")
        sys.exit(1)

    print(f"Reading {src}...")
    wb = load_workbook(src, data_only=True)

    data = {
        'jobs_2026': extract_jobs(wb['2026'] if '2026' in wb.sheetnames else None, 2026),
        'jobs_2025': extract_jobs(wb['2025'] if '2025' in wb.sheetnames else None, 2025),
        'ratecard': extract_ratecard(wb['Ratecard'] if 'Ratecard' in wb.sheetnames else None),
        'sow': extract_sow(wb['SOW'] if 'SOW' in wb.sheetnames else None),
    }

    # Output to data.json in project root (parent of scripts/)
    out_path = Path(__file__).resolve().parent.parent / 'data.json'
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    print(f"\n✓ Wrote {out_path}")
    print(f"  • 2026: {len(data['jobs_2026'])} jobs")
    print(f"  • 2025: {len(data['jobs_2025'])} jobs")
    print(f"  • Ratecard: {len(data['ratecard'])} entries")
    print(f"  • SOW: {len(data['sow'])} entries")
    print(f"\nNext: git add data.json && git commit -m 'update data' && git push")


if __name__ == '__main__':
    main()
