import "../landing.css";

import { ArrowDown, ArrowRight, BellRing, ClipboardList, Plus, QrCode, Smartphone, Store, TrendingUp, Zap } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { Brand } from "../components/Brand.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const menuItems = [
  { name: "Classic Burger", detail: "Juicy patty, fresh veggies", price: "₹129", emoji: "🍔", kind: "burger" },
  { name: "Margherita Pizza", detail: "Tomato, basil, mozzarella", price: "₹199", emoji: "🍕", kind: "pizza" },
  { name: "Cold Coffee", detail: "Chilled and refreshing", price: "₹89", emoji: "🥤", kind: "coffee" },
  { name: "French Fries", detail: "Crispy & golden", price: "₹79", emoji: "🍟", kind: "fries" },
];

const benefits = [
  { title: "Orders in one place", text: "A live board for your shop.", Icon: Zap },
  { title: "No customer app", text: "The menu opens in a browser.", Icon: Smartphone },
  { title: "Table or counter", text: "Fits the way your shop serves.", Icon: TrendingUp },
];

const steps = [
  { number: "01", audience: "SHOP OWNER", title: "Build your menu", description: "Add dishes, prices and categories. Update availability whenever you need to.", Icon: ClipboardList, visual: "menu" },
  { number: "02", audience: "SHOP OWNER", title: "Set out your QR", description: "Create a QR for each table, or one for your counter. Print it or display it on a phone.", Icon: QrCode, visual: "qr" },
  { number: "03", audience: "CUSTOMER", title: "Guests scan and order", description: "The menu opens on their phone. They choose food, place an order and get a token.", Icon: Smartphone, visual: "order" },
  { number: "04", audience: "SHOP OWNER", title: "Prepare and mark ready", description: "See new orders in your dashboard. Tap Ready and the customer gets an alert.", Icon: BellRing, visual: "ready" },
];

function isFinderCell(row, column) {
  const origins = [[0, 0], [0, 14], [14, 0]];
  for (const [top, left] of origins) {
    const x = column - left;
    const y = row - top;
    if (x >= 0 && x < 7 && y >= 0 && y < 7) {
      return x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
    }
  }
  return null;
}

function DecorativeQr() {
  const cells = Array.from({ length: 21 }, (_, row) =>
    Array.from({ length: 21 }, (_, column) => {
      const finder = isFinderCell(row, column);
      return finder ?? ((row * 17 + column * 13 + row * column * 7) % 11 < 5);
    }),
  );

  return (
    <div className="landing-qr-code" aria-hidden="true">
      {cells.flatMap((row, rowIndex) => row.map((filled, columnIndex) => (
        <i key={`${rowIndex}-${columnIndex}`} className={filled ? "is-filled" : ""} />
      )))}
    </div>
  );
}

function ProductVisual() {
  return (
    <div
      className="landing-visual"
      role="img"
      aria-label="A customer browses the Taptray menu on a phone beside a QR ordering stand on a food counter"
    >
      <div className="visual-orbit" />
      <div className="counter-surface" />
      <div className="counter-plant" aria-hidden="true"><i /><i /><i /><i /><span /></div>

      <div className="customer-phone" aria-hidden="true">
        <div className="phone-screen">
          <div className="phone-status"><span>9:41</span><span className="phone-status-icons">● ▰ ▴</span></div>
          <div className="phone-appbar">
            <span className="phone-brand">taptray<span>.</span></span>
            <span className="phone-bag"><span>2</span></span>
          </div>
          <div className="phone-cover">
            <div className="cover-copy">
              <span>GOOD FOOD</span>
              <strong>Good Food<br />Good Mood</strong>
              <small>Fresh flavors. Made for you.</small>
            </div>
            <div className="cover-dish" aria-hidden="true"><span>🍔</span><i>✦</i></div>
          </div>
          <div className="menu-categories" aria-hidden="true">
            <span className="selected">All</span><span>Burgers</span><span>Pizza</span><span>Drinks</span>
          </div>
          <div className="phone-menu-list">
            {menuItems.map((item) => (
              <div className="phone-menu-item" key={item.name}>
                <span className={`food-thumb food-thumb-${item.kind}`}>{item.emoji}</span>
                <span className="food-copy"><b>{item.name}</b><small>{item.detail}</small></span>
                <span className="food-price">{item.price}</span>
                <span className="food-add"><Plus size={12} strokeWidth={2.5} /></span>
              </div>
            ))}
          </div>
          <div className="phone-cart"><span>View Cart (2)</span><b>₹208 <ArrowRight size={12} /></b></div>
        </div>
      </div>

      <div className="qr-stand" aria-hidden="true">
        <div className="stand-card">
          <div className="stand-brand"><span className="stand-brand-mark">t.</span><b>taptray<span>.</span></b></div>
          <DecorativeQr />
          <span className="stand-scan-label">SCAN TO ORDER</span>
          <div className="stand-steps"><span>Scan</span><i /><span>Choose</span><i /><span>Enjoy</span></div>
        </div>
        <div className="stand-foot" />
      </div>

      <div className="scan-annotation" aria-hidden="true">
        <span>Scan<br />Order<br />Enjoy</span>
        <svg viewBox="0 0 90 92" fill="none"><path d="M73 4C56 14 49 32 48 49c-1 15 5 25 15 29" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /><path d="m54 71 10 8 3-12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <span className="visual-caption" aria-hidden="true">A simpler way to order, right where you are.</span>
    </div>
  );
}

function BenefitRow() {
  return (
    <ul className="benefit-row" id="features" aria-label="Taptray benefits">
      {benefits.map(({ title, text, Icon }) => (
        <li className="benefit-item" key={title}>
          <span className="benefit-icon"><Icon size={17} strokeWidth={2.2} /></span>
          <span className="benefit-copy"><b>{title}</b><small>{text}</small></span>
        </li>
      ))}
    </ul>
  );
}

function HowItWorks() {
  return (
    <section className="how-section page-width" id="how-it-works" aria-labelledby="how-heading">
      <div className="how-intro">
        <span className="section-kicker">HOW TAPTRAY WORKS</span>
        <h2 id="how-heading">A simple ordering system for your food shop.</h2>
        <p>TapTray gives your shop a mobile menu and a QR code. Customers order from their browser; you receive and manage each order from one live dashboard.</p>
        <div className="how-audience-note"><Store size={17} /><span>Made for cafes, food stalls, bakeries and counter-service shops.</span></div>
      </div>
      <ol className="how-steps">
        {steps.map(({ number, audience, title, description, Icon, visual }) => (
          <li className={`how-step how-step-${visual}`} key={number}>
            <div className="step-meta"><span className="step-number">{number}</span><span>{audience}</span><span className="step-icon"><Icon size={17} /></span></div>
            <div className={`step-art step-art-${visual}`} aria-hidden="true">
              {visual === "menu" && <div className="step-mini-menu"><b><span className="mini-logo">t.</span> Your menu</b><span>🥪  House special <strong>₹120</strong></span><span>☕  Cold coffee <strong>₹80</strong></span><small>EDIT ANYTIME</small></div>}
              {visual === "qr" && <div className="step-mini-qr"><DecorativeQr /><span>SCAN TO ORDER</span></div>}
              {visual === "order" && <div className="step-mini-order"><span className="mini-order-label">ORDER PLACED</span><b>Token #024</b><span>2 items · ₹200</span><div><i /> In the shop’s order queue</div></div>}
              {visual === "ready" && <div className="step-mini-ready"><span><BellRing size={16} /> READY FOR PICKUP</span><b>Token #024</b><small>Your order is ready. Head to the counter.</small></div>}
            </div>
            <div className="step-copy"><h3>{title}</h3><p>{description}</p></div>
          </li>
        ))}
      </ol>
      <div className="journey-summary"><div><span className="journey-summary-icon"><Smartphone size={18} /></span><p><b>For customers</b><span>Scan · choose · order · collect by token</span></p></div><span className="journey-summary-divider" /><div><span className="journey-summary-icon owner"><BellRing size={18} /></span><p><b>For shop owners</b><span>Publish · receive · prepare · mark ready</span></p></div>
        <Link to="/signup" className="button button-dark journey-cta">Set up your shop <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" replace />;

  return (
    <main className="home-shell">
      <header className="home-nav page-width">
        <Brand />
        <nav className="landing-nav-links" aria-label="Main navigation">
          <a className="active" href="#home" aria-current="page">Home</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="nav-actions">
          <Link className="nav-login" to="/login">Log in</Link>
          <Link className="button button-dark button-small landing-nav-cta" to="/signup">Set up your counter <ArrowRight size={15} /></Link>
        </div>
      </header>

      <section className="landing-hero page-width" id="home" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <div className="landing-eyebrow"><span className="eyebrow-dot" /> MADE FOR INDEPENDENT FOOD BUSINESSES</div>
          <h1 id="hero-heading">Your counter,<br /><em>connected.</em></h1>
          <p className="landing-lede">TapTray gives cafes and food shops a mobile menu and QR ordering. Customers scan, choose and order from their phone. You manage every order from one live dashboard—<strong>no customer app needed.</strong></p>
          <div className="landing-actions">
            <Link to="/signup" className="button button-dark landing-primary">Create your free workspace <ArrowRight size={18} /></Link>
            <a className="landing-secondary" href="#how-it-works"><span className="secondary-arrow"><ArrowDown size={16} /></span><span><b>See how it works</b><small>Four clear steps</small></span></a>
          </div>
          <BenefitRow />
        </div>
        <ProductVisual />
      </section>

      <HowItWorks />

      <footer className="home-footer page-width" id="get-started">
        <Brand />
        <span>Simple ordering for the places that feed us.</span>
        <Link className="footer-cta" to="/signup">Set up your counter <ArrowRight size={15} /></Link>
      </footer>
    </main>
  );
}

