// src/ui/pages/FXDashboardPage.jsx
import React from "react";
import FXKPIGrid from "../components/fx/FXKPIGrid";
import FXTable from "../components/fx/FXTable";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";

export default function FXDashboardPage() {
  return (
    <div className="page" dir="rtl">
      <div className="header">
        <div>
          <h1>داشبورد صرافی (FX)</h1>
          <p>سود و زیان تحقق‌یافته بر مبنای تسویه‌ها</p>
        </div>
      </div>

      <StatusIndicator />

      <FXKPIGrid />

      <div style={{ marginTop: 16 }}>
        <FXTable />
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title">راهنما</div>
        <p style={{ margin: 0, color: "#4b5563" }}>
          روی هر Deal در جدول کلیک کنید تا جزئیات کامل آن در صفحه جداگانه نمایش داده شود.
        </p>
      </div>
    </div>
  );
}

function StatusIndicator() {
  const { fx } = usePortfolioEngine();
  const count = fx?.cards?.length || 0;
  const isEmpty = count === 0;

  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <div className="card-title">وضعیت داده FX</div>
      {isEmpty ? (
        <div style={{ color: "#b91c1c", fontWeight: 700 }}>
          هیچ Dealی بارگذاری نشده—منبع داده را چک کنید (fxCardsSample یا دیتای واقعی).
        </div>
      ) : (
        <div style={{ color: "#166534", fontWeight: 700 }}>
          داده بارگذاری شد. تعداد Dealها: {count}
        </div>
      )}
    </div>
  );
}
