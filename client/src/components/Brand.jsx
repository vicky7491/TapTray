import { Utensils } from "lucide-react";
import { Link } from "react-router-dom";

export function Brand({ light = false }) {
  return (
    <Link to="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="TapTray home">
      <span className="brand-icon"><Utensils size={18} strokeWidth={2.4} /></span>
      <span>taptray<span className="brand-period">.</span></span>
    </Link>
  );
}

