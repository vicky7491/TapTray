import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const HomePage = lazy(() => import("./pages/HomePage.jsx"));
const MenuPage = lazy(() => import("./pages/MenuPage.jsx"));
const TablesPage = lazy(() => import("./pages/TablesPage.jsx"));
const OrdersPage = lazy(() => import("./pages/OrdersPage.jsx"));
const PublicOrderPage = lazy(() => import("./pages/PublicOrderPage.jsx"));
const OrderTrackingPage = lazy(() => import("./pages/OrderTrackingPage.jsx"));

export default function App() {
  return (
    <Suspense fallback={<div className="screen-loader"><span className="loader-dot" />Opening TapTray…</div>}>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route path="/q/:slug/:code" element={<PublicOrderPage />} />
      <Route path="/track/:publicId" element={<OrderTrackingPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/dashboard/menu" element={<MenuPage />} />
        <Route path="/dashboard/tables" element={<TablesPage />} />
        <Route path="/dashboard/orders" element={<OrdersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
