import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppEngineProvider } from "./core/appEngine";
import DashboardPage from "./ui/pages/DashboardPage";
import FXDashboardPage from "./ui/pages/FXDashboardPage";
import FXDealPage from "./ui/pages/FXDealPage";
import FXProjectDetailPage from "./ui/pages/FXProjectDetailPage";
import "./App.css";

export default function App() {
  return (
    <AppEngineProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/fx" replace />} />
          <Route path="/fx" element={<FXDashboardPage />} />
          <Route path="/fx/deals/:id" element={<FXDealPage />} />
          <Route path="/fx/:projectCode" element={<FXProjectDetailPage />} />
          <Route path="/import" element={<DashboardPage />} />
        </Routes>
      </BrowserRouter>
    </AppEngineProvider>
  );
}
