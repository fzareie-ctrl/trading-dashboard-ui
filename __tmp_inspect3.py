# -*- coding: utf-8 -*-
from openpyxl import load_workbook
from collections import Counter
wb=load_workbook('data\\Data 2025-10-19.xlsx', data_only=True)
sh=wb[wb.sheetnames[0]]
c=Counter()
unsettled=[]
for row in sh.iter_rows(min_row=2):
    vals=[cell.value for cell in row]
    if all(v is None for v in vals):
        break
    status=vals[4]
    c[status]+=1
    if status not in ('بله','Yes'):
        unsettled.append(vals[0])
print('status counts', dict(c))
print('unsettled codes', unsettled[:50])
