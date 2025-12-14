from openpyxl import load_workbook
from collections import Counter
wb=load_workbook('data\Data 2025-10-19.xlsx', data_only=True)
for idx in (1,3):
    ws=wb[wb.sheetnames[idx]]
    codes=[]
    for row in ws.iter_rows(min_row=2):
        vals=[c.value for c in row]
        if all(v is None for v in vals):
            break
        pid=vals[0]
        if pid is None:
            continue
        sid=str(pid).strip()
        if sid.lower() in ('total','جمع کل','جمع\u00a0کل'):
            continue
        codes.append(sid)
    dup=[k for k,v in Counter(codes).items() if v>1]
    print(idx, wb.sheetnames[idx], 'rows', len(codes), 'unique', len(set(codes)), 'dups', dup)
