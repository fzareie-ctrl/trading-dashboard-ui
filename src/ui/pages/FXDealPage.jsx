import React from "react";
import { useParams, Link } from "react-router-dom";
import { usePortfolioEngine } from "../../modules/portfolio/portfolioEngine";
import { formatNumber } from "../../utils/formatters";

export default function FXDealPage() {
  const { id } = useParams();
  const { fx } = usePortfolioEngine();
  const cards = fx?.cards || [];

  const card = cards.find((c) => String(c.id) === String(id));

  if (!card) {
    return (
      <div className="page" dir="rtl" style={{ padding: 16 }}>
        <div style={{ marginBottom: 12 }}>
          <Link to="/fx">بازگشت به داشبورد FX</Link>
        </div>
        <div className="card">
          <div className="card-title">کارت پروژهٔ صرافی (FX)</div>
          <div style={{ color: "#b91c1c", marginBottom: 8 }}>کارت پیدا نشد.</div>
          <div style={{ color: "#4b5563" }}>
            تعداد کارت‌های فعلی: {cards.length} (state را بررسی کنید یا شناسه را اصلاح کنید)
          </div>
        </div>
      </div>
    );
  }

  const settlements = card.settlements || card.rows || card.meta?.settlements || [];
  const currency = card.currency || "USD";
  const status = (card.status || "OPEN").toUpperCase();

  return (
    <div className="page" dir="rtl" style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>کارت پروژهٔ صرافی (FX)</h2>
          <p style={{ margin: 0, color: "#4b5563" }}>
            کد Deal: {card.dealCode || card.code || card.id}
          </p>
        </div>
        <div style={{ alignSelf: "center" }}>
          <Link to="/fx">بازگشت به داشبورد FX</Link>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title" style={{ marginBottom: 8 }}>
          اطلاعات پایه
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
          <Info label="شناسه" value={card.id} />
          <Info label="کد Deal" value={card.dealCode || card.code || "-"} />
          <Info label="کد پروژه" value={card.projectCode || "-"} />
          <Info label="مشتری/طرف حساب" value={card.customerName || card.counterparty || "-"} />
          <Info label="ارز پایه" value={currency} />
          <Info label="وضعیت" value={status} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title" style={{ marginBottom: 8 }}>
          خلاصه مالی
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
          <Info label="ورودی" value={`${currency} ${formatNumber(Math.round(card.totalIn || 0))}`} />
          <Info label="خروجی" value={`${currency} ${formatNumber(Math.round(card.totalOut || 0))}`} />
          <Info label="کارمزد" value={`${currency} ${formatNumber(Math.round(card.fee || 0))}`} />
          <Info label="سود/زیان تحقق‌یافته (USD)" value={`USD ${formatNumber(Math.round(card.profit || 0))}`} />
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 8 }}>
          ریز تسویه‌ها / لیجر
        </div>
        {settlements.length === 0 ? (
          <div style={{ color: "#6b7280" }}>موردی ثبت نشده است.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table" dir="rtl">
              <thead>
                <tr>
                  <th>تاریخ</th>
                  <th>نوع</th>
                  <th>مبلغ</th>
                  <th>ارز</th>
                  <th>شرح</th>
                </tr>
              </thead>
              <tbody>
                {settlements.map((s, idx) => (
                  <tr key={s.id || idx}>
                    <td>{s.date || s.settledAt || "-"}</td>
                    <td>{s.type || "-"}</td>
                    <td>{formatNumber(Math.round(s.amount || 0))}</td>
                    <td>{s.currency || currency}</td>
                    <td>{s.note || s.title || s.description || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <span style={{ fontSize: 12, color: "#6b7280" }}>{label}</span>
      <span style={{ fontWeight: 700 }}>{value}</span>
    </div>
  );
}
