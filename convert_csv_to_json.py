#!/usr/bin/env python3
"""
Convert CSV from trading-dashboard-loader to JSON for trading-dashboard-ui
"""
import csv
import json
from pathlib import Path
from datetime import datetime

def convert_csv_to_json(csv_path, json_output_path):
    """
    Read CSV and convert to portfolio JSON format
    """
    projects = []
    
    try:
        with open(csv_path, 'r', encoding='utf-8-sig') as csvfile:
            reader = csv.DictReader(csvfile)
            
            if not reader.fieldnames:
                print(f"❌ CSV فایل خالی است یا ستون‌های ندارد")
                return False
            
            print(f"✓ CSV ستون‌ها: {reader.fieldnames}")
            
            for row_idx, row in enumerate(reader, start=2):
                try:
                    # ساخت پروژه از ردیف CSV
                    project = {
                        "id": row.get("ID") or row.get("id") or str(row_idx),
                        "code": row.get("Code") or row.get("code") or row.get("ID") or str(row_idx),
                        "name": row.get("Name") or row.get("name") or f"Project {row_idx}",
                        "customer": {
                            "name": row.get("Customer") or row.get("customer") or "Unknown",
                            "country": row.get("Country") or row.get("country") or None
                        },
                        "productGroup": row.get("Product Group") or row.get("product_group") or "General",
                        "contract": {
                            "currency": row.get("Currency") or row.get("currency") or "USD",
                            "salesAmount": float(row.get("Sales Amount") or row.get("sales_amount") or 0),
                            "purchaseAmount": float(row.get("Purchase Amount") or row.get("purchase_amount") or 0),
                            "term": row.get("Term") or row.get("term") or row.get("Incoterm") or ""
                        },
                        "dates": {
                            "start": row.get("Start Date") or row.get("start_date") or None,
                            "plannedDelivery": row.get("Planned Delivery") or row.get("planned_delivery") or None,
                            "actualDelivery": row.get("Actual Delivery") or row.get("actual_delivery") or None
                        },
                        "status": row.get("Status") or row.get("status") or "IN_PROGRESS",
                        "progress": float(row.get("Progress") or row.get("progress") or 0),
                        "financials": {
                            "npv": float(row.get("NPV") or row.get("npv") or 0),
                            "irr": float(row.get("IRR") or row.get("irr") or 0),
                            "grossMargin": float(row.get("Gross Margin") or row.get("gross_margin") or 0),
                            "totalInflow": float(row.get("Total Inflow") or row.get("total_inflow") or 0),
                            "totalOutflow": float(row.get("Total Outflow") or row.get("total_outflow") or 0),
                            "netCash": float(row.get("Net Cash") or row.get("net_cash") or 0),
                            "receivables": float(row.get("Receivables") or row.get("receivables") or 0),
                            "payables": float(row.get("Payables") or row.get("payables") or 0)
                        },
                        "risk": {
                            "level": row.get("Risk Level") or row.get("risk_level") or "LOW",
                            "tags": [],
                            "notes": row.get("Risk Notes") or row.get("risk_notes") or ""
                        },
                        "cashflows": []
                    }
                    
                    projects.append(project)
                
                except Exception as e:
                    print(f"⚠ ردیف {row_idx} خطا: {e}")
                    continue
        
        # ساخت JSON نهایی
        portfolio_json = {
            "generatedAt": datetime.now().isoformat(),
            "currency": "USD",
            "projects": projects
        }
        
        # نوشتن به فایل
        with open(json_output_path, 'w', encoding='utf-8') as jsonfile:
            json.dump(portfolio_json, jsonfile, indent=2, ensure_ascii=False)
        
        print(f"✓ {len(projects)} پروژه از CSV به JSON تبدیل شد")
        print(f"✓ فایل JSON ذخیره شد: {json_output_path}")
        return True
    
    except FileNotFoundError:
        print(f"❌ فایل CSV یافت نشد: {csv_path}")
        return False
    except Exception as e:
        print(f"❌ خطا: {e}")
        return False

if __name__ == "__main__":
    csv_file = Path(__file__).parent / "public" / "data" / "source.csv"
    json_file = Path(__file__).parent / "public" / "data" / "portfolio.json"
    
    print(f"CSV فایل: {csv_file}")
    print(f"JSON خروجی: {json_file}")
    print()
    
    if convert_csv_to_json(str(csv_file), str(json_file)):
        print("\n✅ موفق!")
    else:
        print("\n❌ ناموفق")
