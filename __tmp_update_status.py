from openpyxl import load_workbook
import json
from pathlib import Path

excel_path = Path('data') / 'Data 2025-10-19.xlsx'
json_path = Path('public/data/portfolio.json')

wb = load_workbook(excel_path, data_only=True)
sheets = wb.sheetnames
status_map = {}

# finished contracts (sheet 0)
ws_fin = wb[sheets[0]]
for row in ws_fin.iter_rows(min_row=2):
    vals = [c.value for c in row]
    if all(v is None for v in vals):
        break
    pid, settle = vals[0], vals[4]
    if pid is None:
        break
    sid = str(pid).strip()
    low = str(settle).strip().lower() if settle is not None else ''
    if sid.lower() in ('total', 'جمع کل', 'جمع کل'):
        continue
    status = 'DELIVERED_SETTLED' if low in ('yes', 'بله', 'بلی') else 'DELIVERED_UNSETTLED'
    status_map[sid] = status

# in-progress from sheet 1 and sheet 3 (Table 2)
for idx in (1, 3):
    ws = wb[sheets[idx]]
    for row in ws.iter_rows(min_row=2):
        vals = [c.value for c in row]
        if all(v is None for v in vals):
            break
        pid = vals[0]
        if pid is None:
            break
        sid = str(pid).strip()
        if sid.lower() in ('total', 'جمع کل', 'جمع کل'):
            continue
        status_map.setdefault(sid, 'IN_PROGRESS')

with json_path.open('r', encoding='utf-8') as f:
    data = json.load(f)
updated = 0
missing = []
for p in data.get('projects', []):
    sid = str(p.get('id') or p.get('code') or '').strip()
    if not sid:
        continue
    if sid in status_map:
        if p.get('status') != status_map[sid]:
            updated += 1
        p['status'] = status_map[sid]
    else:
        missing.append(sid)

with json_path.open('w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print('statuses updated', updated)
print('mapped ids', len(status_map))
print('missing in excel', len(missing))
