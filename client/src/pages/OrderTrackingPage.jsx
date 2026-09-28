import { io } from "socket.io-client";
import { useEffect, useState } from "react";
import { ArrowLeft, BellRing, Check, CircleCheck, Clock3, Utensils, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getApiError, http } from "../api/http.js";
import { getSocketOrigin } from "../api/realtime.js";

function decodeBase64Url(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const bytes = window.atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bytes, (character) => character.charCodeAt(0));
}

function saveTrackingLinkInWorker(registration, publicId, token) {
  return new Promise((resolve) => {
    const worker = registration.active || registration.waiting || registration.installing;
    if (!worker || !window.MessageChannel) return resolve();
    const channel = new MessageChannel();
    const timeout = window.setTimeout(resolve, 1500);
    channel.port1.onmessage = () => { window.clearTimeout(timeout); resolve(); };
    worker.postMessage({ type: "SAVE_ORDER_TRACKING_LINK", publicId, token }, [channel.port2]);
  });
}

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    const script = existing || document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Secure checkout could not be loaded. Please try again."));
    if (!existing) document.body.appendChild(script);
  });
}

const stages = ["PLACED", "ACCEPTED", "PREPARING", "READY", "COMPLETED"];
const labels = { PLACED: "Order placed", ACCEPTED: "Accepted by the shop", PREPARING: "Being prepared", READY: "Ready for you", COMPLETED: "Order complete", CANCELLED: "Order cancelled" };
const formatPrice = (value, currency = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);

export default function OrderTrackingPage() {
  const { publicId } = useParams();
  const trackingToken = window.location.hash.slice(1);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [readyNotice, setReadyNotice] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");

  useEffect(() => {
    let active = true;
    let polling;
    let lastKnownStatus = null;
    const noteReadyTransition = (nextStatus) => {
      if (nextStatus === "READY" && lastKnownStatus !== "READY") setReadyNotice(true);
      else if (nextStatus !== "READY") setReadyNotice(false);
      lastKnownStatus = nextStatus;
    };
    const refresh = async () => {
      try {
        const { data } = await http.get(`/public/orders/${publicId}`, { headers: { "X-Order-Tracking-Token": trackingToken } });
        if (active) {
          noteReadyTransition(data.data.order.orderStatus);
          setOrder(data.data.order);
          setError("");
        }
      } catch (reason) { if (active) setError(getApiError(reason)); }
    };
    refresh();
    const socket = io(getSocketOrigin(), { withCredentials: true, transports: ["websocket", "polling"] });
    socket.on("connect", () => socket.emit("watch-order", { publicId, trackingToken }));
    socket.on("order:status", (update) => {
      noteReadyTransition(update.orderStatus);
      setOrder((current) => current ? { ...current, orderStatus: update.orderStatus } : current);
    });
    socket.on("payment:updated", (update) => setOrder((current) => current ? { ...current, paymentStatus: update.paymentStatus } : current));
    polling = window.setInterval(refresh, 12000);
    return () => { active = false; window.clearInterval(polling); socket.disconnect(); };
  }, [publicId, trackingToken]);

  async function enableReadyNotifications() {
    setNotificationMessage("");
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Push notifications aren’t available in this browser.");
      if (!window.isSecureContext) throw new Error("Notifications need a secure HTTPS connection. Open this site on its HTTPS address.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Allow notifications in your browser settings to receive a ready alert.");
      const { data } = await http.get("/public/notifications/vapid-key");
      if (!data.data.enabled || !data.data.publicKey) throw new Error("Shop notifications haven’t been configured yet.");
      await navigator.serviceWorker.register("/sw.js");
      const readyRegistration = await navigator.serviceWorker.ready;
      const subscription = await readyRegistration.pushManager.getSubscription() || await readyRegistration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeBase64Url(data.data.publicKey) });
      await saveTrackingLinkInWorker(readyRegistration, publicId, trackingToken);
      await http.post(`/public/orders/${publicId}/push-subscription`, subscription.toJSON(), { headers: { "X-Order-Tracking-Token": trackingToken } });
      setNotificationsEnabled(true);
      setNotificationMessage("Ready alerts are on for this order.");
    } catch (reason) {
      setNotificationMessage(reason?.response?.data?.message || reason?.message || getApiError(reason));
    }
  }

  async function payOnline() {
    if (!order?.razorpayOrderId || !order.razorpayKeyId) return;
    setPaymentBusy(true); setPaymentMessage("");
    try {
      await loadRazorpayCheckout();
      const checkout = new window.Razorpay({
        key: order.razorpayKeyId,
        amount: Math.round(order.total * 100),
        currency: order.currency,
        name: order.businessName,
        description: `Token #${String(order.orderNumber).padStart(3, "0")}`,
        order_id: order.razorpayOrderId,
        handler: async (result) => {
          try {
            const { data } = await http.post(`/public/orders/${publicId}/payment/verify`, result, { headers: { "X-Order-Tracking-Token": trackingToken } });
            setOrder(data.data.order);
            setPaymentMessage("Payment received. The shop has your order.");
            setPaymentBusy(false);
          } catch (reason) { setPaymentMessage(getApiError(reason)); setPaymentBusy(false); }
        },
        modal: { ondismiss: () => { setPaymentMessage("Payment wasn’t completed. You can try again here."); setPaymentBusy(false); } },
        theme: { color: "#2e5b48" },
        retry: { enabled: true },
      });
      checkout.on("payment.failed", () => { setPaymentMessage("Payment didn’t go through. You can try again here."); setPaymentBusy(false); });
      checkout.open();
    } catch (reason) { setPaymentMessage(reason?.message || getApiError(reason)); setPaymentBusy(false); }
  }

  if (error && !order) return <main className="customer-error"><span><CircleCheck size={23} /></span><h1>This order link has expired.</h1><p>{error}</p><Link className="text-action" to="/">Back to TapTray <ArrowLeft size={14} /></Link></main>;
  if (!order) return <div className="customer-loader"><span className="loader-dot" />Finding your order…</div>;

  const currentIndex = stages.indexOf(order.orderStatus);
  const isCompleted = order.orderStatus === "COMPLETED";
  return <main className={`tracking-shell ${isCompleted ? "order-complete" : ""}`}>
    <header className="tracking-header"><Link to="/" className="brand"><span className="brand-icon"><Utensils size={17} /></span><span>taptray<span className="brand-period">.</span></span></Link><span>ORDER STATUS</span></header>
    {readyNotice && order.orderStatus === "READY" && <div className="tracking-ready-alert" role="status"><span className="tracking-ready-alert-icon"><BellRing size={19} /></span><span className="tracking-ready-alert-copy"><b>Your order is ready!</b><small>Collect token #{String(order.orderNumber).padStart(3, "0")} at the counter.</small></span><button type="button" onClick={() => setReadyNotice(false)} aria-label="Dismiss ready alert"><X size={18} /></button></div>}
    <section className="tracking-card">
      <div className={`tracking-hero ${order.orderStatus === "CANCELLED" ? "cancelled" : ""} ${isCompleted ? "completed" : ""}`} aria-live="polite" aria-atomic="true">
        {isCompleted && <div className="completion-confetti" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</div>}
        <span className="tracking-check">{isCompleted ? <Check size={34} strokeWidth={2.8} /> : <Clock3 size={21} />}</span>
        {isCompleted ? <span className="completion-label">ORDER HANDED OVER · TOKEN #{String(order.orderNumber).padStart(3, "0")}</span> : <span className="customer-kicker">TOKEN #{String(order.orderNumber).padStart(3, "0")}</span>}
        <h1>{isCompleted ? "Your order is complete!" : labels[order.orderStatus] || "Order received"}</h1>
        <p>{order.orderStatus === "READY" ? "Your order is ready. Head to the counter to collect it." : isCompleted ? "Thanks for ordering with us. Enjoy every bite!" : order.orderStatus === "CANCELLED" ? "Please contact the business if you need help." : `Thanks, ${order.customerName}. We’ll update this page as your order moves along.`}</p>
      </div>
      {!isCompleted && <div className="tracking-notification-control"><button className="button button-outline" onClick={enableReadyNotifications} disabled={notificationsEnabled}>{notificationsEnabled ? "Ready alerts enabled" : "Notify me when it’s ready"}</button>{notificationMessage && <small role="status">{notificationMessage}</small>}</div>}
      {order.orderStatus !== "CANCELLED" && <div className="tracking-steps">{stages.map((stage, index) => <div className={`tracking-step ${currentIndex >= index ? "complete" : ""} ${order.orderStatus === stage ? "current" : ""}`} key={stage}><span>{currentIndex > index ? <Check size={12} /> : index + 1}</span><div><b>{labels[stage]}</b>{order.orderStatus === stage && <small>Current status</small>}</div></div>)}</div>}
      <section className="tracking-summary"><div className="tracking-summary-head"><div><span className="customer-kicker">{order.tableName}</span><h2>Your order</h2></div><span className={`payment-state ${order.paymentStatus === "PAID" ? "paid" : ""}`}>{order.paymentStatus === "PAID" ? "Paid" : ({ RAZORPAY: "Pay online", UPI_AT_COUNTER: "UPI at counter", CASH_AT_COUNTER: "Cash at counter", UPI: "UPI at counter", CASH: "Cash at counter" }[order.paymentMethod] || "Payment pending")}</span></div><div className="tracking-items">{order.items.map((item, index) => <div key={`${item.name}-${index}`}><span><b>{item.quantity}×</b> {item.name}</span><strong>{formatPrice(item.lineTotal, order.currency)}</strong></div>)}</div>{order.notes && <div className="tracking-note">Your note: “{order.notes}”</div>}<div className="tracking-total"><span>Total</span><strong>{formatPrice(order.total, order.currency)}</strong></div>{order.paymentMethod === "RAZORPAY" && order.paymentStatus !== "PAID" && <div className="tracking-pay-online"><p>Complete your payment securely. Your token is #{String(order.orderNumber).padStart(3, "0")}.</p><button className="button button-dark" onClick={payOnline} disabled={paymentBusy || !order.razorpayOrderId || !order.razorpayKeyId}>{paymentBusy ? "Opening checkout…" : "Pay online with Razorpay"}</button>{paymentMessage && <small role="status">{paymentMessage}</small>}</div>}</section>
      <div className="tracking-help"><span>NEED HELP?</span><p>Show this page at the counter and mention token <b>#{String(order.orderNumber).padStart(3, "0")}</b>.</p></div>
    </section>
    <footer className="tracking-footer">ORDERING POWERED BY <b>taptray<span>.</span></b></footer>
  </main>;
}
