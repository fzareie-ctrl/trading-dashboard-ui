const fs = require('fs');
const path = require('path');
const id = process.argv[2] || '220051';
const file = path.join(__dirname, '..', 'public', 'data', 'portfolio.json');
const raw = fs.readFileSync(file, 'utf8');
const data = JSON.parse(raw);
const proj = (data.projects || []).find(p => String(p.id) === String(id) || String(p.code) === String(id));
if (!proj) { console.error('Project not found:', id); process.exit(2); }
const contract = proj.contract || {};
const fin = proj.financials || {};
const cf = Array.isArray(proj.cashflows) ? proj.cashflows : [];

const sumInflows = cf.reduce((s,c)=> s + (typeof c.amount === 'number' && c.type === 'IN' ? c.amount : 0), 0);
const sumOutflows = cf.reduce((s,c)=> s + (typeof c.amount === 'number' && c.type === 'OUT' ? Math.abs(c.amount) : 0), 0);
const sumAll = cf.reduce((s,c)=> s + (typeof c.amount === 'number' ? c.amount : 0), 0);

console.log('Project:', proj.code || proj.id, '-', proj.name || '');
console.log('contract.salesAmount:', contract.salesAmount);
console.log('contract.purchaseAmount:', contract.purchaseAmount);
console.log('financials.totalInflow:', fin.totalInflow);
console.log('financials.totalOutflow:', fin.totalOutflow);
console.log('financials.grossMargin:', fin.grossMargin);
console.log('financials.netCash:', fin.netCash);
console.log('financials.npv:', fin.npv);
console.log('financials.irr:', fin.irr);
console.log('cashflows count:', cf.length);
console.log('sum IN amounts (actual receipts):', sumInflows.toFixed(2));
console.log('sum OUT amounts (actual payments):', sumOutflows.toFixed(2));
console.log('sum all amounts (signed):', sumAll.toFixed(2));
console.log('\nDerived comparisons:');
console.log('contract.salesAmount vs sumInflows:', contract.salesAmount, sumInflows.toFixed(2));
console.log('contract.purchaseAmount vs sumOutflows:', contract.purchaseAmount, sumOutflows.toFixed(2));
console.log('netCash vs (sumInflows - sumOutflows):', fin.netCash, (sumInflows - sumOutflows).toFixed(2));
console.log('grossMargin vs (sales - purchase):', fin.grossMargin, ((contract.salesAmount||0) - (contract.purchaseAmount||0)).toFixed(2));

console.log('\nCashflow lines:');
cf.forEach(c=> console.log(c.date, c.type, c.amount, c.currency));
