// src/ui/layout/Layout.jsx
import React from "react";

export function Layout({ children }) {
  return (
    <div className="app">
      {/* اگر بعداً هدر و لوگو خواستی، اینجا اضافه می‌کنیم */}
      {children}
    </div>
  );
}
