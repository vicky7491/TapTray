import { io } from "socket.io-client";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, CircleCheck, Clock3, Utensils } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getApiError, http } from "../api/http.js";
import { getSocketOrigin } from "../api/realtime.js";

const stages = ["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED"];
const labels = { PLACED: "Order placed", ACCEPTED: "Accepted by the shop", PREPARING: "Being prepared", READY: "Ready for you", COMPLETED: "Order complete", CANCELLED: "Order cancelled" };
const formatPrice = (value, currency = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);

export default function OrderTrackingPage() {
  const { publicId } = useParams();
  const trackingToken = window.location.hash.slice(1);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let polling;
    const refresh = async () => {
      try {
        const { data } = await http.get(`/public/orders/${publicId}`, { headers: { "X-Order-Tracking-Token": trackingToken } });
        if (active) { setOrder(data.data.order); setError(""); }
      } catch (reason) { if (active) setError(getApiError(reason)); }
    };
    refresh();
    const socket = io(getSocketOrigin(), { withCredentials: true, transports: ["websocket", "polling"] });
    socket.on("connect", () => socket.emit("watch-order", { publicId, trackingToken }));
    socket.on("order:status", (update) => setOrder((current) => current ? { ...current, orderStatus: update.orderStatus } : current));
    polling = window.setInterval(refresh, 12000);
    return () => { active = false; window.clearInterval(polling); socket.disconnect(); };
  }, [publicId, trackingToken]);

  if (error && !order) return <main className="customer-error"><span><CircleCheck size={23} /></span><h1>This order link has expired.</h1><p>{error}</p><Link className="text-action" to="/">Back to TapTray <ArrowLeft size={14} /></Link></main>;
  if (!order) return <div className="customer-loader"><span className="loader-dot" />Finding your order…</div>;

  const currentIndex = stages.indexOf(order.orderStatus);
  return <main className="tracking-shell">
    <header className="tracking-header"><Link to="/" className="brand"><span className="brand-icon"><Utensils size={17} /></span><span>taptray<span className="brand-period">.</span></span></Link><span>ORDER STATUS</span></header>
    <section className="tracking-card">
      <div className={`tracking-hero ${order.orderStatus === "CANCELLED" ? "cancelled" : ""}`}><span className="tracking-check">{order.orderStatus === "COMPLETED" ? <Check size={22} /> : <Clock3 size={21} />}</span><span className="customer-kicker">ORDER #{order.orderNumber}</span><h1>{labels[order.orderStatus] || "Order received"}</h1><p>{order.orderStatus === "READY" ? "Your order is ready. Head to the counter to collect it." : order.orderStatus === "COMPLETED" ? "Thanks for ordering. Enjoy your meal!" : order.orderStatus === "CANCELLED" ? "Please contact the business if you need help." : `Thanks, ${order.customerName}. We’ll update this page as your order moves along.`}</p></div>
      {order.orderStatus !== "CANCELLED" && <div className="tracking-steps">{stages.map((stage, index) => <div className={`tracking-step ${currentIndex >= index ? "complete" : ""} ${order.orderStatus === stage ? "current" : ""}`} key={stage}><span>{currentIndex > index ? <Check size={12} /> : index + 1}</span><div><b>{labels[stage]}</b>{order.orderStatus === stage && <small>Current status</small>}</div></div>)}</div>}
      <section className="tracking-summary"><div className="tracking-summary-head"><div><span className="customer-kicker">{order.tableName}</span><h2>Your order</h2></div><span className="payment-state">Pay at counter</span></div><div className="tracking-items">{order.items.map((item, index) => <div key={`${item.name}-${index}`}><span><b>{item.quantity}×</b> {item.name}</span><strong>{formatPrice(item.lineTotal, order.currency)}</strong></div>)}</div>{order.notes && <div className="tracking-note">Your note: “{order.notes}”</div>}<div className="tracking-total"><span>Total</span><strong>{formatPrice(order.total, order.currency)}</strong></div></section>
      <div className="tracking-help"><span>NEED HELP?</span><p>Show this page at the counter and mention order <b>#{order.orderNumber}</b>.</p></div>
    </section>
    <footer className="tracking-footer">ORDERING POWERED BY <b>taptray<span>.</span></b></footer>
  </main>;
}
