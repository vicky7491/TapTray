import { io } from "socket.io-client";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BellRing, Check, Clock3, LoaderCircle, Utensils } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardFrame from "../components/DashboardFrame.jsx";
import { getApiError, http } from "../api/http.js";
import { getSocketOrigin } from "../api/realtime.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useBusinesses } from "../hooks/useBusinesses.js";

const columns = [
  { title: "New orders", statuses: ["PLACED", "ACCEPTED"], icon: BellRing },
  { title: "Preparing", statuses: ["PREPARING"], icon: Utensils },
  { title: "Ready for pickup", statuses: ["READY"], icon: Check },
];
const nextStatus = { PLACED: "ACCEPTED", ACCEPTED: "PREPARING", PREPARING: "READY", READY: "COMPLETED" };
const nextLabel = { PLACED: "Accept order", ACCEPTED: "Start preparing", PREPARING: "Mark ready", READY: "Complete order" };

function formatPrice(value, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
}

function OrderCard({ order, currency, onStatus, onPaid, savingId }) {
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(order.createdAt));
  return <article className="order-card">
    <div className="order-card-head"><div><span className="order-number">TOKEN #{String(order.orderNumber).padStart(3, "0")}</span><span className={`order-badge ${order.orderStatus.toLowerCase()}`}>{order.orderStatus.replace("_", " ")}</span></div><small>{time}</small></div>
    <div className="order-customer"><b>{order.customer.name}</b><span>{order.orderType === "DINE_IN" ? `${order.table?.name || "Table"} · Dine in` : order.orderType === "PICKUP" ? "Pickup counter" : "Takeaway"}</span></div>
    <div className="order-items">{order.items.map((item, index) => <div key={`${item.productPublicId}-${index}`}><span><b>{item.quantity}×</b> {item.name}</span><small>{formatPrice(item.lineTotal, currency)}</small></div>)}</div>
    <div className={`order-payment ${order.paymentStatus === "PAID" ? "paid" : ""}`}><span>{({ RAZORPAY: "Online · Razorpay", UPI_AT_COUNTER: "UPI at counter", CASH_AT_COUNTER: "Cash at counter", UPI: "UPI at counter", CASH: "Cash at counter" }[order.paymentMethod] || "Payment")}</span><b>{order.paymentStatus === "PAID" ? "Paid" : "Payment due"}</b></div>
    {order.notes && <div className="order-notes"><span>NOTE</span>{order.notes}</div>}
    <div className="order-card-foot"><div><small>TOTAL</small><b>{formatPrice(order.total, currency)}</b></div><span className="order-card-actions">{order.paymentStatus !== "PAID" && ["CASH_AT_COUNTER", "UPI_AT_COUNTER", "CASH", "UPI"].includes(order.paymentMethod) && <button className="button button-outline" disabled={savingId === order.id} onClick={() => onPaid(order)}>Mark paid</button>}{nextStatus[order.orderStatus] && <button className="button button-dark" disabled={savingId === order.id} onClick={() => onStatus(order, nextStatus[order.orderStatus])}>{savingId === order.id ? <LoaderCircle size={14} className="spin" /> : nextLabel[order.orderStatus]}<ArrowRight size={14} /></button>}</span></div>
  </article>;
}

export default function OrdersPage() {
  const { user, logout } = useAuth();
  const { businesses, business, businessId, setBusinessId, loading, error: workspaceError } = useBusinesses();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!businessId) return;
    let active = true;
    const refreshOrders = () => http.get(`/businesses/${businessId}/orders`).then(({ data }) => { if (active) setOrders(data.data.orders); })
      .catch((reason) => { if (active) setError(getApiError(reason)); })
      .finally(() => { if (active) setLoadingOrders(false); });
    setLoadingOrders(true);
    refreshOrders();

    const socket = io(getSocketOrigin(), { withCredentials: true, transports: ["websocket", "polling"] });
    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join-business", { businessId }, (result) => {
        if (!result?.ok) setError("Could not subscribe to this business’s live orders.");
        else refreshOrders();
      });
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("order:new", (order) => {
      setOrders((items) => [order, ...items.filter((item) => item.id !== order.id)]);
      setNotice(`New order #${order.orderNumber} received`);
      if ("Notification" in window && Notification.permission === "granted") new Notification(`New order #${order.orderNumber}`, { body: `${order.items.length} items · ${formatPrice(order.total, business?.settings?.currency || "INR")}` });
    });
    socket.on("order:updated", (order) => setOrders((items) => items.map((item) => item.id === order.id ? order : item)));
    return () => { active = false; socket.disconnect(); };
  }, [businessId, business?.settings?.currency]);

  useEffect(() => { if (!notice) return undefined; const id = window.setTimeout(() => setNotice(""), 4500); return () => window.clearTimeout(id); }, [notice]);

  async function changeStatus(order, orderStatus) {
    setSavingId(order.id); setError("");
    try {
      const { data } = await http.patch(`/businesses/${businessId}/orders/${order.id}/status`, { orderStatus });
      setOrders((items) => items.map((item) => item.id === order.id ? data.data.order : item));
    } catch (reason) { setError(getApiError(reason)); } finally { setSavingId(""); }
  }

  async function markPaid(order) {
    setSavingId(order.id); setError("");
    try {
      const { data } = await http.patch(`/businesses/${businessId}/orders/${order.id}/payment`, { paymentStatus: "PAID" });
      setOrders((items) => items.map((item) => item.id === order.id ? data.data.order : item));
    } catch (reason) { setError(getApiError(reason)); } finally { setSavingId(""); }
  }

  const activeOrders = useMemo(() => orders.filter((order) => !["COMPLETED", "CANCELLED"].includes(order.orderStatus)), [orders]);
  const completedOrders = orders.filter((order) => ["COMPLETED", "CANCELLED"].includes(order.orderStatus));

  if (loading) return <div className="screen-loader"><span className="loader-dot" />Loading your businesses…</div>;

  return <DashboardFrame user={user} title="Orders" onLogout={logout}>
    <div className="dashboard-content management-content orders-content">
      <div className="dashboard-heading-row"><div><span className="page-kicker">LIVE ORDER BOARD</span><h1>Keep things moving.</h1><p>New customer orders show up here as soon as they’re placed.</p></div><div className="orders-heading-actions"><span className={`live-indicator ${connected ? "online" : ""}`}><i /> {connected ? "Live updates on" : "Connecting…"}</span>{businesses.length > 1 && <select className="text-input" value={businessId} onChange={(event) => setBusinessId(event.target.value)}>{businesses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}</div></div>
      {(error || workspaceError) && <div className="form-alert dashboard-alert" role="alert">{error || workspaceError}</div>}
      {notice && <div className="order-toast"><BellRing size={16} /> {notice}</div>}
      {!business ? <section className="empty-panel"><span className="empty-icon">01</span><h2>Add a business to receive orders</h2><p>Set up your business profile before you start taking QR orders.</p><Link className="button button-dark" to="/dashboard">Set up your business <ArrowRight size={15} /></Link></section> : loadingOrders ? <div className="orders-loading"><span className="loader-dot" /> Loading your orders…</div> : <>
        <div className="orders-summary"><div><span>OPEN ORDERS</span><b>{activeOrders.length}</b></div><div><span>READY</span><b>{orders.filter((order) => order.orderStatus === "READY").length}</b></div><div><span>COMPLETED</span><b>{completedOrders.length}</b></div><div className="orders-summary-note"><Clock3 size={15} /> Customer can follow their order from the link after checkout.</div></div>
        {activeOrders.length === 0 && <div className="empty-panel order-empty"><span className="empty-icon"><BellRing size={22} /></span><h2>No orders yet</h2><p>When a customer places an order, it will appear here automatically.</p><Link to="/dashboard/tables" className="text-action">Set up your QR codes <ArrowRight size={14} /></Link></div>}
        {activeOrders.length > 0 && <div className="order-board">{columns.map((column) => {
          const ColumnIcon = column.icon;
          const columnOrders = activeOrders.filter((order) => column.statuses.includes(order.orderStatus));
          return <section className="order-column" key={column.title}><div className="order-column-head"><div><ColumnIcon size={16} /><h2>{column.title}</h2></div><span>{columnOrders.length}</span></div>{columnOrders.length === 0 ? <div className="column-empty">Nothing here right now.</div> : columnOrders.map((order) => <OrderCard key={order.id} order={order} currency={business.settings?.currency || "INR"} onStatus={changeStatus} onPaid={markPaid} savingId={savingId} />)}</section>;
        })}</div>}
        {completedOrders.length > 0 && <details className="completed-orders"><summary>Recently completed or cancelled <span>{completedOrders.length}</span></summary><div className="completed-list">{completedOrders.slice(0, 12).map((order) => <div key={order.id}><b>Token #{String(order.orderNumber).padStart(3, "0")} · {order.customer.name}</b><span>{order.orderStatus} · {formatPrice(order.total, business.settings?.currency || "INR")}</span></div>)}</div></details>}
      </>}
    </div>
  </DashboardFrame>;
}
