import { BRAND } from "../../../lib/brand";

export default function ExtensionPage() {
  return (
    <main className="container" style={{ padding: "40px 20px 60px", maxWidth: 760 }}>
      <h1 style={{ fontSize: 30, letterSpacing: "-.02em", marginTop: 0 }}>Get the {BRAND} Chrome extension</h1>
      <p className="muted">
        Open any laptop, phone, TV or appliance on <b>Amazon</b>, <b>Flipkart</b>, <b>Croma</b>, <b>Reliance Digital</b>, <b>Vijay Sales</b>, <b>Tata CLiQ</b>, <b>JioMart</b> or brand stores (Samsung, Mi, OnePlus, LG, HP, Dell, Lenovo…) and a “Real cost” button appears.
        Click it and the full report slides in beside the product — no copy-pasting.
      </p>
      <a className="btn" href="/truecost-extension.zip" download>Download extension (.zip)</a>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="k">Install in 1 minute</div>
        <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
          <li>Download the zip above and <b>unzip</b> it.</li>
          <li>Open <code>chrome://extensions</code> in Chrome and switch on <b>Developer mode</b> (top right).</li>
          <li>Click <b>Load unpacked</b> and select the unzipped <code>truecost-extension</code> folder.</li>
          <li>Click the puzzle icon in Chrome's toolbar and <b>pin</b> {BRAND} so it's always visible.</li>
          <li>Open any product on a supported store and click the <b>₹ Real cost</b> button on the right edge.</li>
        </ol>
      </div>
      <p className="note">Why not one click? Chrome only allows one-click installs from the Chrome Web Store, which takes a few days to review. We'll publish there after the hackathon. Until then, the steps above take about a minute — or just use the web app, which shows the same reports.</p>
      <p className="note">The extension only reads the product name and price on the page you are viewing, in your own browser. It sends nothing else.</p>
    </main>
  );
}
