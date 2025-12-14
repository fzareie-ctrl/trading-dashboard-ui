# -*- coding: utf-8 -*- 
from openpyxl import load_workbook 
wb=load_workbook('data\\Data 2025-10-19.xlsx', data_only=True) 
sheets=wb.sheetnames 
for idx in [0,1,3,4]: 
    name=sheets[idx] 
    ws=wb[name] 
    rows=[] 
    for r in ws.iter_rows(min_row=2): 
        vals=[c.value for c in r] 
        if all(v is None for v in vals): 
            break 
        rows.append(vals) 
    print('\n',idx, name, 'rows', len(rows)) 
    for row in rows[:5]: 
        print([row[i] for i in range(min(len(row),8))]) 
