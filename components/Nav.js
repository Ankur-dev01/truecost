import { BRAND } from "../lib/brand";

export default function Nav() {
  return (
    <nav className="nav">
      <div className="container">
        <a href="/" className="logo"><span className="logo-mark">₹</span>{BRAND}</a>
        <div className="nav-links">
          <a href="/#check">Check a product</a>
          <a href="/vault">My Vault</a>
          <a href="/extension">Get the extension</a>
        </div>
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        {BRAND} · Built for PS-03 “Reimagining Shopping with AI”. We never tell you to buy or not — we show the real cost and you decide.
      </div>
    </footer>
  );
}
