import { NextResponse } from "next/server";
import { ALLOWED_HOSTS } from "../../lib/links";

export const dynamic = "force-dynamic";

// Partner codes, set in Vercel once each affiliate programme approves us.
function withPartnerCode(u) {
  const h = u.hostname.replace(/^www\./, "");
  if (h.endsWith("amazon.in") && process.env.AMAZON_TAG) u.searchParams.set("tag", process.env.AMAZON_TAG);
  if (h.endsWith("flipkart.com") && process.env.FLIPKART_AFFID) u.searchParams.set("affid", process.env.FLIPKART_AFFID);
  u.searchParams.set("utm_source", "truecost");
  u.searchParams.set("utm_medium", "referral");
  return u;
}

export function GET(req) {
  const sp = new URL(req.url).searchParams;
  const to = sp.get("to") || "";
  let u;
  try { u = new URL(to); } catch { return NextResponse.redirect(new URL("/", req.url)); }
  const host = u.hostname.replace(/^www\./, "");
  const ok = /^https?:$/.test(u.protocol) && ALLOWED_HOSTS.some((a) => host === a || host.endsWith("." + a));
  if (!ok) return NextResponse.redirect(new URL("/", req.url));
  // Click log: this is what partner commissions are reconciled against.
  console.log(`click kind=${sp.get("kind") || "-"} partner=${sp.get("p") || host} host=${host}`);
  return NextResponse.redirect(withPartnerCode(u).toString(), 302);
}
