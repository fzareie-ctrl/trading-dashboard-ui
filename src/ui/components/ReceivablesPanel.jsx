// src/ui/components/ReceivablesPanel.jsx
import React from "react";
import { useReceivablesEngine } from "../../modules/metrics/receivablesEngine";
import { formatNumber, formatDate } from "../../utils/formatters";
import "./SectionStyles.css";

const delayClass = (days) => {
  if (days === null || days === undefined) return "delay-unknown";
  if (days <= 60) return "delay-ok";
  if (days <= 100) return "delay-warn";
  return "delay-bad";
};

export default function ReceivablesPanel() {
  const { overdueItems = [], totalOverdue = 0, currency, totalDelayCost = 0 } = useReceivablesEngine();

  const handleRowClick = (projectCode) => {
    if (!projectCode) return;
    const base = window.location.origin + window.location.pathname;
    const url = `${base}?detail=1&project=${encodeURIComponent(projectCode)}`;
    window.open(url, "_blank");
  };

  const handlePrint = () => {
    const printWin = window.open("", "print-receivables");
    if (!printWin) return;

    const rowsHtml =
      overdueItems.length === 0
        ? `<tr><td colspan="6" style="text-align:center;padding:10px;">داده‌ای برای نمایش وجود ندارد.</td></tr>`
        : overdueItems
            .map(
              (item) => `
              <tr>
                <td>${item.customerName || ""}</td>
                <td>${item.projectCode || ""}</td>
                <td>${formatDate(item.deliveryDate) || ""}</td>
                <td>${item.daysOverdue ?? ""}</td>
                <td>${formatNumber(item.delayCost || 0)} ${currency}</td>
                <td>${formatNumber(item.amount)} ${currency}</td>
              </tr>`
            )
            .join("");

    printWin.document.write(`
      <html>
        <head>
          <title>ترکیب بدهکاران</title>
          <style>
            @page { size: A4 portrait; margin: 12mm; }
            body { font-family: "Vazirmatn","IRANSansWeb","Tahoma","Segoe UI","Arial",sans-serif; direction: rtl; text-align: right; margin: 0; padding: 0; }
            .wrap { padding: 0; }
            .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
            .logo { height: 38px; object-fit: contain; }
            h1 { margin: 0; font-size: 18px; }
            p { margin: 4px 0 0; font-size: 12px; color: #555; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            thead th { background: #f3f4f6; }
            th, td { padding: 6px 8px; border-bottom: 1px solid #e5e7eb; text-align: right; white-space: nowrap; }
            tfoot td { font-weight: 600; }
            .delay-badge { display:inline-block; padding:4px 8px; border-radius:999px; font-size:12px; font-weight:600; }
            .delay-ok { background:#ecfdf3; color:#166534; }
            .delay-warn { background:#fff7ed; color:#c2410c; }
            .delay-bad { background:#fef2f2; color:#b91c1c; }
            .delay-unknown { background:#f3f4f6; color:#4b5563; }
          </style>
        </head>
        <body>
          <div class="wrap">
            <div class="header">
              <div>
                <h1>ترکیب بدهکاران</h1>
                <p>مجموع دریافتنی‌ها: ${formatNumber(totalOverdue)} ${currency} | هزینه تأخیر: ${formatNumber(totalDelayCost)} ${currency}</p>
              </div>
              <img src="/logo.jpg" class="logo" alt="logo" />
            </div>
            <table>
              <thead>
                <tr>
                  <th>مشتری</th>
                  <th>کد پروژه</th>
                  <th>تاریخ تحویل</th>
                  <th>روز تأخیر</th>
                  <th>هزینه مالی تأخیر</th>
                  <th>مبلغ</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
              ${
                overdueItems.length > 0
                  ? `<tfoot>
                      <tr>
                        <td colspan="4" style="text-align:left;">جمع</td>
                        <td>${formatNumber(totalDelayCost)} ${currency}</td>
                        <td>${formatNumber(totalOverdue)} ${currency}</td>
                      </tr>
                    </tfoot>`
                  : ""
              }
            </table>
          </div>
        </body>
      </html>
    `);
    printWin.document.close();
    printWin.focus();
    printWin.print();
    printWin.close();
  };

  return (
    <section className="top-customers receivables-printable">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ margin: "0 0 4px 0" }}>ترکیب بدهکاران</h2>
          <p style={{ margin: 0 }}>
            مجموع دریافتنی‌ها: {formatNumber(totalOverdue)} {currency} | هزینه تأخیر:{" "}
            {formatNumber(totalDelayCost)} {currency}
          </p>
        </div>
        <button type="button" className="btn-print no-print" onClick={handlePrint}>
          چاپ / PDF
        </button>
      </div>

      <table className="top-customers-table">
        <thead>
          <tr>
            <th>مشتری</th>
            <th>کد پروژه</th>
            <th>تاریخ تحویل</th>
            <th>روز تأخیر</th>
            <th>هزینه مالی تأخیر</th>
            <th>مبلغ</th>
          </tr>
        </thead>
        <tbody>
          {overdueItems.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ textAlign: "center", padding: "10px" }}>
                داده‌ای برای نمایش وجود ندارد.
              </td>
            </tr>
          ) : (
            overdueItems.map((item) => (
              <tr
                key={`${item.projectId || item.projectCode}-${item.amount}`}
                onClick={() => handleRowClick(item.projectCode)}
                style={{ cursor: "pointer" }}
              >
            <td>{item.customerName}</td>
            <td>{item.projectCode}</td>
            <td>{formatDate(item.deliveryDate)}</td>
            <td>
              <span className={`delay-badge ${delayClass(item.daysOverdue)}`}>
                {item.daysOverdue ?? "نامشخص"}
              </span>
            </td>
            <td>
              {formatNumber(item.delayCost || 0)} {currency}
            </td>
            <td>
              {formatNumber(item.amount)} {currency}
            </td>
              </tr>
            ))
          )}
        </tbody>
          {overdueItems.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={5} style={{ textAlign: "left", fontWeight: 600 }}>جمع</td>
                <td style={{ fontWeight: 600 }}>
                  {formatNumber(totalOverdue)} {currency}
                </td>
              </tr>
            </tfoot>
        )}
      </table>
    </section>
  );
}
