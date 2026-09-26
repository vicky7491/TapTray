import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, CircleHelp, Minus, Plus, Search, Utensils, WifiOff, X } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { getApiError, http } from "../api/http.js";

const formatPrice = (value, currency = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);

export default function PublicOrderPage() {
  const { slug, code } = useParams();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(null);
  const [categoryId, setCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH_AT_COUNTER");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    let active = true;
    http.get(`/public/business/${encodeURIComponent(slug)}/${encodeURIComponent(code)}`).then(({ data }) => {
      if (active) setMenu(data.data);
    }).catch((reason) => { if (active) setError(getApiError(reason)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, code]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, []);

  useEffect(() => {
    const handleInstall = (event) => { event.preventDefault(); setInstallPrompt(event); };
    window.addEventListener("beforeinstallprompt", handleInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleInstall);
  }, []);

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  }

  const products = menu?.products || [];
  const categories = menu?.categories || [];
  const currency = menu?.business?.currency || "INR";
  const cartProducts = useMemo(() => Object.entries(cart).map(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
    return product ? { ...product, quantity } : null;
  }).filter(Boolean), [cart, products]);
  const itemCount = cartProducts.reduce((sum, product) => sum + product.quantity, 0);
  const total = cartProducts.reduce((sum, product) => sum + product.price * product.quantity, 0);
  const visibleProducts = products.filter((product) => (categoryId === "all" || product.categoryId === categoryId) && (!search.trim() || `${product.name} ${product.description}`.toLowerCase().includes(search.toLowerCase())));

  function adjust(product, delta) {
    setCart((items) => {
      const quantity = Math.max(0, Math.min(20, (items[product.id] || 0) + delta));
      const next = { ...items };
      if (quantity) next[product.id] = quantity;
      else delete next[product.id];
      return next;
    });
  }

  async function placeOrder(event) {
    event.preventDefault();
    if (!online) { setError("Connection lost. Reconnect to place your order."); return; }
    if (!itemCount) return;
    setError(""); setPlacing(true);
    try {
      const { data } = await http.post(`/public/business/${encodeURIComponent(slug)}/${encodeURIComponent(code)}/orders`, {
        customer: { name: customerName.trim(), phone: phone.trim() },
        items: cartProducts.map((product) => ({ productId: product.id, quantity: product.quantity })),
        notes: notes.trim(),
        paymentMethod,
      });
      const order = data.data.order;
      navigate(`/track/${order.publicId}#${order.trackingToken}`, { replace: true });
    } catch (reason) { setError(getApiError(reason)); } finally { setPlacing(false); }
  }

  if (loading) return <div className="customer-loader"><span className="loader-dot" />Opening the menu…</div>;
  if (!menu) return <main className="customer-error"><span><CircleHelp size={24} /></span><h1>We couldn’t find this ordering page.</h1><p>{error || "Check that the QR code is still active, then try scanning again."}</p></main>;

  const business = menu.business;
  const dineIn = menu.table.type === "TABLE";
  return <main className="customer-app" style={{ "--store-primary": business.theme?.primaryColor || "#2e5b48", "--store-accent": business.theme?.accentColor || "#e8a765" }}>
    {!online && <div className="offline-banner"><WifiOff size={14} /> You’re offline. Reconnect to place your order.</div>}
    <header className="customer-header"><div className="customer-brand-mark">{business.logo ? <img src={business.logo} alt="" /> : <Utensils size={19} />}</div><div className="customer-brand-info"><b>{business.name}</b><span>{menu.table.name} · {dineIn ? "Dine in" : "Counter pickup"}</span></div><span className={`open-status ${business.isAcceptingOrders ? "" : "closed"}`}><i />{business.isAcceptingOrders ? "Taking orders" : "Not taking orders"}</span></header>
    <section className={`customer-welcome ${business.coverImage ? "has-cover" : ""}`} style={business.coverImage ? { backgroundImage: `linear-gradient(90deg, #f2f1e9f2 0%, #f2f1e9d9 46%, #f2f1e970 100%), url("${business.coverImage}")` } : undefined}><div><span className="customer-kicker">GOOD FOOD, MADE EASY</span><h1>What sounds<br />good today?</h1>{business.description && <p>{business.description}</p>}</div><div className="welcome-decoration">🥡</div></section>
    <div className="customer-search"><Search size={16} /><input aria-label="Search the menu" placeholder="Search dishes…" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={15} /></button>}</div>
    <nav className="category-chips" aria-label="Menu categories"><button className={categoryId === "all" ? "active" : ""} onClick={() => setCategoryId("all")}>All items</button>{categories.map((category) => <button key={category.id} className={categoryId === category.id ? "active" : ""} onClick={() => setCategoryId(category.id)}>{category.name}</button>)}</nav>
    <section className="customer-menu-section"><div className="customer-section-title"><div><span className="customer-kicker">{categoryId === "all" ? "FROM OUR KITCHEN" : "EXPLORE THE MENU"}</span><h2>{categoryId === "all" ? "The good stuff" : categories.find((item) => item.id === categoryId)?.name}</h2></div><span>{visibleProducts.length} items</span></div>
      {visibleProducts.length === 0 ? <div className="customer-empty"><span>🍴</span><b>{products.length ? "No dishes match that search." : "The menu is being prepared."}</b><small>Check back in a little while.</small></div> : <div className="customer-product-list">{visibleProducts.map((product) => <article className={`customer-product ${!product.isAvailable ? "sold-out" : ""}`} key={product.id}>
        <div className="customer-product-copy"><span className={`diet-dot ${product.isVegetarian ? "veg" : "nonveg"}`} /><h3>{product.name}</h3><p>{product.description || ""}</p><b className="customer-price">{formatPrice(product.price, currency)}</b>{!product.isAvailable && <span className="unavailable-label">Currently unavailable</span>}</div>
        <div className="customer-product-media">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} loading="lazy" /> : <span>{product.isVegetarian ? "🥗" : "🍽️"}</span>}{product.isAvailable && (cart[product.id] ? <div className="quantity-control"><button onClick={() => adjust(product, -1)} aria-label={`Remove one ${product.name}`}><Minus size={13} /></button><b>{cart[product.id]}</b><button onClick={() => adjust(product, 1)} aria-label={`Add one ${product.name}`}><Plus size={13} /></button></div> : <button className="add-item-button" onClick={() => adjust(product, 1)} aria-label={`Add ${product.name} to order`}><Plus size={16} /></button>)}</div>
      </article>)}</div>}
    </section>
    <footer className="customer-footer"><span>ORDERING POWERED BY</span><b>taptray<span>.</span></b>{installPrompt && <button onClick={installApp}>Add to home screen</button>}</footer>
    {itemCount > 0 && <button className="cart-bar" onClick={() => setCheckoutOpen(true)}><span className="cart-count">{itemCount}</span><span><b>{itemCount} {itemCount === 1 ? "item" : "items"}</b><small>Review your order</small></span><strong>{formatPrice(total, currency)}</strong><ArrowRight size={17} /></button>}
    {checkoutOpen && <div className="checkout-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}><section className="checkout-sheet" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
      <div className="checkout-handle" /><div className="checkout-top"><div><span className="customer-kicker">ALMOST THERE</span><h2 id="checkout-title">Review your order</h2></div><button className="icon-button" onClick={() => setCheckoutOpen(false)} aria-label="Close checkout"><X size={18} /></button></div>
      <div className="checkout-items">{cartProducts.map((product) => <div key={product.id}><span><b>{product.quantity}×</b> {product.name}</span><strong>{formatPrice(product.price * product.quantity, currency)}</strong></div>)}</div>
      <div className="checkout-total"><span>{paymentMethod === "RAZORPAY" ? "Total · secure online checkout" : "Total"}</span><strong>{formatPrice(total, currency)}</strong></div>
      <form className="checkout-form" onSubmit={placeOrder}><label><span>Your name *</span><input autoComplete="name" required maxLength="80" placeholder="What should we call you?" value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></label><label><span>Phone number <small>Optional</small></span><input type="tel" autoComplete="tel" maxLength="30" placeholder="For order updates" value={phone} onChange={(event) => setPhone(event.target.value)} /></label><label><span>Order note <small>Optional</small></span><textarea rows="2" maxLength="300" placeholder="e.g. Less spicy, please" value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
        <fieldset className="payment-choice-group"><legend>How would you like to pay?</legend>
          {menu.business.onlinePaymentsAvailable && <button type="button" className={`payment-choice ${paymentMethod === "RAZORPAY" ? "selected" : ""}`} onClick={() => setPaymentMethod("RAZORPAY")}><span className="payment-choice-radio" /><span><b>Pay online</b><small>UPI and other secure options</small></span></button>}
          <button type="button" className={`payment-choice ${paymentMethod === "CASH_AT_COUNTER" ? "selected" : ""}`} onClick={() => setPaymentMethod("CASH_AT_COUNTER")}><span className="payment-choice-radio" /><span><b>Cash at the counter</b><small>Pay when you collect</small></span></button>
          <button type="button" className={`payment-choice ${paymentMethod === "UPI_AT_COUNTER" ? "selected" : ""}`} onClick={() => setPaymentMethod("UPI_AT_COUNTER")}><span className="payment-choice-radio" /><span><b>UPI at the counter</b><small>Scan the shop’s QR when you collect</small></span></button>
        </fieldset>
        {error && <div className="form-alert" role="alert">{error}</div>}
        {!business.isAcceptingOrders && <div className="form-alert">This business isn’t taking orders right now.</div>}
        <button className="button button-dark checkout-submit" type="submit" disabled={placing || !online || !business.isAcceptingOrders || !itemCount}>{placing ? "Sending your order…" : paymentMethod === "RAZORPAY" ? "Place order · Continue to payment" : "Place order"}<ArrowRight size={16} /></button>
        <small className="checkout-privacy"><Check size={12} /> No account needed. Your order goes straight to the business.</small>
      </form>
    </section></div>}
  </main>;
}
