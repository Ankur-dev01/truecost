import { BRAND } from "../lib/brand";

export default function Nav() {
  return (
    <nav className="nav" aria-label="Main">
      <div className="container">
        <a href="/" className="logo"><span className="logo-mark">₹</span>{BRAND}</a>
        <div className="nav-links">
          <a href="/#check">Check a product</a>
          <a href="/vault">My Vault</a>
          <a href="/extension" className="cta">Add to Chrome</a>
        </div>
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        {BRAND} shows what owning something really costs. We never tell you to buy or not, and no brand pays to appear here.
      </div>
    </footer>
  );
}
