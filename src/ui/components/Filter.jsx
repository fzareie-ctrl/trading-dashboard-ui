import React from "react";
import "./Filter.css";

export default function Filter({ label, value, onChange, options }) {
  return (
    <div className="filter-group">
      <label>{label}:</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </div>
  );
}
