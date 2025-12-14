from openpyxl import load_workbook
wb=load_workbook('data\Data 2025-10-19.xlsx', data_only=True)
done=set()
for row in wb[wb.sheetnames[0]].iter_rows(min_row=2):
    vals=[c.value for c in row]
    if all(v is None for v in vals):
        break
    done.add(str(vals[0]).strip())
curr=set()
for row in wb[wb.sheetnames[1]].iter_rows(min_row=2):
    vals=[c.value for c in row]
    if all(v is None for v in vals):
        break
    curr.add(str(vals[0]).strip())
print('finished',len(done),'current',len(curr))
all_ids=done|curr
print('total unique',len(all_ids))
print('overlap',len(done&curr))
