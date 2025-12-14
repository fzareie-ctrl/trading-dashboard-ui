// src/ui/components/DiscountControls.jsx
import React from "react";
import { useDiscountEngine } from "../../modules/discount/discountEngine";

export default function DiscountControls() {
  const { discountRate, setDiscountRate } = useDiscountEngine();

  const handleChange = (e) => {
    const value = Number(e.target.value);
    if (Number.isNaN(value)) return;
    // تبدیل درصد به اعشاری (مثلاً ۱۲٪ → ۰.۱۲)
    setDiscountRate(value / 100);
  };

  return (
    <div className="discount-controls">
      <label>
        نرخ تنزیل (٪):
        <input
          type="number"
          min="0"
          max="100"
          step="0.5"
          value={(discountRate * 100).toFixed(1)}
          onChange={handleChange}
        />
      </label>
    </div>
  );
}
