import json 
from collections import Counter 
data=json.load(open('public/data/portfolio.json','r',encoding='utf-8')) 
ids={'220004','230758','230610'} 
for p in data['projects']: 
    if str(p.get('id')) in ids: 
        print(p.get('id'), p.get('status')) 
c=Counter(p['status'] for p in data['projects']) 
print(c) 
