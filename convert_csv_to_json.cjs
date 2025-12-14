#!/usr/bin/env node
/**
 * Convert CSV to portfolio JSON using Node.js
 * Usage: node convert_csv_to_json.cjs
 */

const fs = require('fs');
const path = require('path');

// Simple CSV parser
function parseCSV(csvContent) {
  const lines = csvContent.split('\n').filter(line => line.trim());
  if (lines.length < 2) throw new Error('CSV فایل خالی است یا تنها header دارد');
  
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const rows = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });
    rows.push(row);
  }
  
  return { headers, rows };
}

function getVal(row, ...keys) {
  for (const key of keys) {
    if (row[key] && row[key].trim()) return row[key].trim();
  }
  return '';
}

function getNumVal(row, ...keys) {
  const val = getVal(row, ...keys);
  return isNaN(parseFloat(val)) ? 0 : parseFloat(val);
}

function convertCSVtoJSON(csvPath, jsonPath) {
  try {
    console.log(`📂 CSV خوندن: ${csvPath}`);
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const { headers, rows } = parseCSV(csvContent);
    
    console.log(`✓ ستون‌ها: ${headers.join(', ')}`);
    console.log(`✓ تعداد ردیف‌ها: ${rows.length}`);
    
    const projects = rows.map((row, idx) => ({
      id: getVal(row, 'ID', 'id', 'Code', 'code') || String(idx + 1),
      code: getVal(row, 'Code', 'code', 'ID', 'id') || String(idx + 1),
      name: getVal(row, 'Name', 'name', 'Project', 'project'),
      customer: {
        name: getVal(row, 'Customer', 'customer', 'Company', 'company') || 'Unknown',
        country: getVal(row, 'Country', 'country') || null
      },
      productGroup: getVal(row, 'Product Group', 'product_group', 'Type', 'type') || 'General',
      equipmentType: getVal(row, 'Equipment', 'equipment', 'Item', 'item') || '',
      contract: {
        currency: getVal(row, 'Currency', 'currency') || 'USD',
        salesAmount: getNumVal(row, 'Sales Amount', 'sales_amount', 'Sales', 'sales'),
        purchaseAmount: getNumVal(row, 'Purchase Amount', 'purchase_amount', 'Purchase', 'purchase'),
        term: getVal(row, 'Term', 'term', 'Incoterm', 'Incoterms') || ''
      },
      dates: {
        start: getVal(row, 'Start Date', 'start_date', 'Start') || null,
        plannedDelivery: getVal(row, 'Planned Delivery', 'planned_delivery', 'Planned') || null,
        actualDelivery: getVal(row, 'Actual Delivery', 'actual_delivery', 'Delivered') || null
      },
      status: getVal(row, 'Status', 'status') || 'IN_PROGRESS',
      progress: getNumVal(row, 'Progress', 'progress') / 100 || 0,
      financials: {
        npv: getNumVal(row, 'NPV', 'npv'),
        irr: getNumVal(row, 'IRR', 'irr') / 100 || 0,
        npvAllPayments: 0,
        grossMargin: getNumVal(row, 'Gross Margin', 'gross_margin', 'Margin'),
        totalInflow: getNumVal(row, 'Total Inflow', 'total_inflow', 'Inflow'),
        totalOutflow: getNumVal(row, 'Total Outflow', 'total_outflow', 'Outflow'),
        netCash: getNumVal(row, 'Net Cash', 'net_cash'),
        receivables: getNumVal(row, 'Receivables', 'receivables'),
        payables: getNumVal(row, 'Payables', 'payables')
      },
      risk: {
        level: getVal(row, 'Risk Level', 'risk_level', 'Risk') || 'LOW',
        tags: [],
        notes: getVal(row, 'Risk Notes', 'risk_notes', 'Notes') || ''
      },
      milestones: [],
      cashflows: []
    }));
    
    const portfolio = {
      generatedAt: new Date().toISOString(),
      currency: 'USD',
      projects
    };
    
    fs.writeFileSync(jsonPath, JSON.stringify(portfolio, null, 2), 'utf-8');
    console.log(`✅ ${projects.length} پروژه ذخیره شد: ${jsonPath}`);
    return true;
  } catch (error) {
    console.error(`❌ خطا: ${error.message}`);
    return false;
  }
}

// اجرا
const csvPath = path.join(__dirname, 'data', 'Data 2025-10-19.csv');
const jsonPath = path.join(__dirname, 'public', 'data', 'portfolio.json');

if (!fs.existsSync(csvPath)) {
  console.error(`❌ CSV یافت نشد: ${csvPath}`);
  console.log(`📂 فایل‌های موجود در ${path.dirname(csvPath)}:`);
  try {
    fs.readdirSync(path.dirname(csvPath)).forEach(f => console.log(`   - ${f}`));
  } catch (e) {
    console.log(`   (پوشه موجود نیست)`);
  }
  process.exit(1);
}

convertCSVtoJSON(csvPath, jsonPath);
