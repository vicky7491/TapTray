import { useEffect, useState } from "react";
import { Building2, BellRing, ClipboardList, LayoutGrid, LogOut, Store, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { io } from "socket.io-client";
import { http } from "../api/http.js";
import { getSocketOrigin } from "../api/realtime.js";
import { Brand } from "./Brand.jsx";

const navigation = [
  { to: "/dashboard", label: "Business profile", icon: Store, end: true },
  { to: "/dashboard/menu", label: "Menu", icon: LayoutGrid },
  { to: "/dashboard/tables", label: "Tables & QR", icon: Building2 },
  { to: "/dashboard/orders", label: "Orders", icon: ClipboardList },
];

export default function DashboardFrame({ user, title, children, onLogout }) {
  const [liveOrder, setLiveOrder] = useState(null);

  useEffect(() => {
    if (title === "Orders") return undefined;
    let active = true;
    let socket;
    http.get("/businesses").then(({ data }) => {
      if (!active || !data.data.businesses.length) return;
      socket = io(getSocketOrigin(), { withCredentials: true, transports: ["websocket", "polling"] });
      const businesses = data.data.businesses;
      socket.on("connect", () => businesses.forEach((business) => socket.emit("join-business", { businessId: business.id })));
      socket.on("order:new", (order) => {
        const business = businesses.find((item) => item.id === order.businessId);
        setLiveOrder({ orderNumber: order.orderNumber, businessName: business?.name || "Your business" });
        if ("Notification" in window && Notification.permission === "granted") new Notification(`New order #${order.orderNumber}`, { body: `${business?.name || "Your business"} received a new order.` });
      });
    }).catch(() => {});
    return () => { active = false; socket?.disconnect(); };
  }, [title]);

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Brand />
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Workspace">
          {navigation.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}><Icon size={17} /><b>{label}</b></NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user"><span className="avatar">{user?.name?.charAt(0)?.toUpperCase() || "O"}</span><div><b>{user?.name}</b><small>Business owner</small></div></div>
          <button className="logout-button" onClick={onLogout}><LogOut size={15} /> Log out</button>
        </div>
      </aside>
      <main className="dashboard-main">
        <header className="dashboard-top"><span>Workspace <i /> {title}</span><div className="dashboard-top-actions"><div className="owner-chip"><span className="status-dot" /> Owner account</div><button className="top-logout" onClick={onLogout} aria-label="Log out"><LogOut size={15} /></button></div></header>
        {liveOrder && <div className="global-order-toast" role="status"><BellRing size={15} /><span><b>New order #{liveOrder.orderNumber}</b><small>{liveOrder.businessName} · just arrived</small></span><NavLink to="/dashboard/orders">View order</NavLink><button onClick={() => setLiveOrder(null)} aria-label="Dismiss notification"><X size={15} /></button></div>}
        {children}
      </main>
    </div>
  );
}
