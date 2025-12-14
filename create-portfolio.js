#!/usr/bin/env node
/**
 * Convert Excel sheets to proper portfolio.json
 */
const fs = require('fs');
const path = require('path');

const jsonPath = path.join(__dirname, 'data', 'excel_all_sheets.json');
const outputPath = path.join(__dirname, 'public', 'data', 'portfolio.json');

try {
  const allSheets = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  
  // شیت اول: قراردادهای خاتمه یافته
  const sheetName = Object.keys(allSheets)[0];
  const rows = allSheets[sheetName];
  
  if (!rows || rows.length < 2) {
    throw new Error('No data found');
  }
  
  const headers = rows[0];
  const projects = [];
  
  // Parse each row
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    
    // Skip empty rows
    if (!row || !row[0]) continue;
    
    const project = {
      id: String(row[0] || `proj_${i}`),
      code: String(row[0] || `proj_${i}`),
      name: row[3] ? `${row[0]} - ${row[3]}` : String(row[0]),
      customer: {
        name: row[1] || 'Unknown',
        country: null
      },
      productGroup: row[3] || 'General',
      equipmentType: row[3] || '',
      contract: {
        currency: 'USD',
        salesAmount: parseFloat(row[13]) || 0,
        purchaseAmount: parseFloat(row[15]) || 0
      },
      dates: {
        start: row[7] ? new Date(row[7]).toISOString().split('T')[0] : null,
        plannedDelivery: null,
        actualDelivery: row[8] ? new Date(row[8]).toISOString().split('T')[0] : null
      },
      status: row[4] === 'بله' ? 'DELIVERED_SETTLED' : 'DELIVERED_UNSETTLED',
      progress: 1,
      financials: {
        npv: parseFloat(row[22]) || 0,
        irr: 0,
        npvAllPayments: 0,
        grossMargin: (parseFloat(row[13]) || 0) - (parseFloat(row[15]) || 0),
        totalInflow: parseFloat(row[14]) || 0,
        totalOutflow: parseFloat(row[16]) || 0 + parseFloat(row[17]) || 0,
        netCash: (parseFloat(row[14]) || 0) - (parseFloat(row[16]) || 0) - (parseFloat(row[17]) || 0),
        receivables: 0,
        payables: 0
      },
      risk: {
        level: 'LOW',
        tags: [],
        notes: ''
      },
      milestones: [],
      cashflows: []
    };
    
    projects.push(project);
  }
  
  const portfolio = {
    generatedAt: new Date().toISOString(),
    currency: 'USD',
    projects
  };
  
  fs.writeFileSync(outputPath, JSON.stringify(portfolio, null, 2), 'utf-8');
  console.log(`Successfully created portfolio.json with ${projects.length} projects`);
  
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
