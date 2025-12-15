import React from "react";
import { AppEngineProvider } from "./core/appEngine";
import FXDashboardPage from "./ui/pages/FXDashboardPage";
import "./App.css";

export default function App() {
  return (
    <AppEngineProvider>
      <FXDashboardPage />
    </AppEngineProvider>
  );
}
