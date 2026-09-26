import "../landing.css";

import { ArrowDown, ArrowRight, Plus, Smartphone, TrendingUp, Zap } from "lucide-react";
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
  { title: "Faster service", text: "Less waiting, more orders.", Icon: Zap },
  { title: "No app needed", text: "A menu in every browser.", Icon: Smartphone },
  { title: "More returning guests", text: "An easier way to come back.", Icon: TrendingUp },
];

const steps = [
  { number: "01", title: "Add your menu", description: "Set up your food items and categories." },
  { number: "02", title: "Put out a QR", description: "Place the code at your counter or table." },
  { number: "03", title: "Take your first order", description: "Orders arrive in one simple dashboard." },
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
        <span className="section-kicker">GET STARTED IN MINUTES</span>
        <h2 id="how-heading">Three steps to your first order.</h2>
      </div>
      <ol className="how-steps">
        {steps.map((step) => (
          <li className="how-step" key={step.number}>
            <span className="step-number">{step.number}</span>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </li>
        ))}
      </ol>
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
          <p className="landing-lede">Give every table and food counter a simple way to order. Your customers scan, choose, and place an order. <strong>You stay in control.</strong></p>
          <div className="landing-actions">
            <Link to="/signup" className="button button-dark landing-primary">Create your free workspace <ArrowRight size={18} /></Link>
            <a className="landing-secondary" href="#how-it-works"><span className="secondary-arrow"><ArrowDown size={16} /></span><span><b>See how it works</b><small>Three simple steps</small></span></a>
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

