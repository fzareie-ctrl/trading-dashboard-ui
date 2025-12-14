from openpyxl import load_workbook
import json
from pathlib import Path

excel_path = Path('data') / 'Data 2025-10-19.xlsx'
json_path = Path('public/data/portfolio.json')

wb = load_workbook(excel_path, data_only=True)

def norm_code(val):
    if val is None:
        return None
    s = str(val).strip()
    if s.lower() in ('total','جمع کل','جمع کل','nan',''):
        return None
    # if numeric like 230758.0 -> int
    try:
        f = float(s)
        if f.is_integer():
            s = str(int(f))
    except:
        pass
    return s

status_map = {}

# finished contracts (sheet 0)
ws_fin = wb[wb.sheetnames[0]]
for row in ws_fin.iter_rows(min_row=2):
    vals = [c.value for c in row]
    if all(v is None for v in vals):
        break
    sid = norm_code(vals[0])
    if not sid:
        continue
    settle = vals[4]
    if not isinstance(settle, str):
        # skip anomalous status (e.g. numeric row)
        continue
    low = settle.strip().lower()
    status = 'DELIVERED_SETTLED' if low in ('yes','بله','بلی') else 'DELIVERED_UNSETTLED'
    status_map[sid] = status

# ongoing (sheet 1)
ws_curr = wb[wb.sheetnames[1]]
for row in ws_curr.iter_rows(min_row=2):
    vals=[c.value for c in row]
    if all(v is None for v in vals):
        break
    sid = norm_code(vals[0])
    if not sid:
        continue
    status_map[sid] = 'IN_PROGRESS'

# Table 2 (Inprogress) sheet idx 3, code is column 1
ws_t2 = wb[wb.sheetnames[3]]
for row in ws_t2.iter_rows(min_row=2):
    vals=[c.value for c in row]
    if all(v is None for v in vals):
        break
    sid = norm_code(vals[1])
    if not sid:
        continue
    status_map.setdefault(sid, 'IN_PROGRESS')

with json_path.open('r', encoding='utf-8') as f:
    data = json.load(f)
updated=0
missing=[]
for p in data.get('projects', []):
    sid = norm_code(p.get('id') or p.get('code'))
    if not sid:
        continue
    if sid in status_map:
        if p.get('status') != status_map[sid]:
            updated+=1
        p['status']=status_map[sid]
    else:
        missing.append(sid)

with json_path.open('w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

from collections import Counter
c=Counter(status_map.values())
print('status_map counts', dict(c))
print('updated', updated, 'missing', len(missing))
