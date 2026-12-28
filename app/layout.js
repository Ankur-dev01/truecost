import "./globals.css";
import { BRAND, TAGLINE } from "../lib/brand";

export const metadata = {
  title: `${BRAND} — the real cost of owning electronics`,
  description: TAGLINE,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
