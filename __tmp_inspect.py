from openpyxl import load_workbook 
wb=load_workbook('data\\Data 2025-10-19.xlsx', data_only=True) 
print('sheets:', wb.sheetnames) 
for name in wb.sheetnames: 
    ws=wb[name] 
    header=[cell.value for cell in next(ws.iter_rows(min_row=1, max_row=1))] 
    print('---', name) 
    print(header) 
