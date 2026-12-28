import SearchBox from "../../components/SearchBox";
import { BRAND } from "../../lib/brand";
import { HEROES, COMPARATORS } from "../../lib/heroes";
import { realCost, normalize, inr } from "../../lib/calc";

const chips = [
  ["MacBook Air M4", "macbook-air-m4"],
  ["HP 15 (i5, 16GB)", "hp-15-i5"],
  ["Galaxy S26", "galaxy-s26"],
  ["iPhone 17", "iphone-17"],
  ["LG 242 L fridge (3★)", "lg-fridge-242-3star"],
];

export default function Home() {
  const mac = realCost(normalize(HEROES.find((h) => h.id === "macbook-air-m4")), { years: 3 });
  const hp = realCost(normalize(HEROES.find((h) => h.id === "hp-15-i5")), { years: 3 });
  const f3 = realCost(normalize(HEROES.find((h) => h.id === "lg-fridge-242-3star")), { tariff: 8 });
  const f5 = realCost(normalize(COMPARATORS["fridge-5star-typical"]), { tariff: 8 });

  return (
    <main>
      <section className="hero" id="check">
        <div className="container">
          <span className="eyebrow">For laptops, phones, tablets, TVs, fridges, washing machines & ACs</span>
          <h1>See what it will <em>really</em> cost you — before you buy it.</h1>
          <p className="lead">
            The price tag is only the start. {BRAND} shows the resale value, repair costs, electricity bill and whether a newer
            model is about to launch — then tells you the best time to sell. You decide.
          </p>
          <SearchBox />
          <div className="chips">
            <span className="muted small" style={{ alignSelf: "center" }}>Try:</span>
            {chips.map(([label, id]) => <a key={id} className="chip" href={`/report?id=${id}`}>{label}</a>)}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container">
          <h2>The cheaper option isn't always cheaper.</h2>
          <p className="muted">Real numbers from our demo products — real cost = what you pay − what you get back + likely repairs (+ electricity).</p>
          <div className="grid2" style={{ marginTop: 20 }}>
            <div className="card">
              <div className="k">Laptops · kept for 3 years</div>
              <div className="alt"><div><b>HP 15 (i5)</b><div className="note">{inr(59990)} to buy</div></div><div className="per">{inr(hp.perYear)}<span className="note">/yr</span></div></div>
              <div className="alt"><div><b>MacBook Air M4</b><div className="note">{inr(84990)} to buy</div></div><div className="per">{inr(mac.perYear)}<span className="note">/yr</span></div></div>
              <p className="small" style={{ marginBottom: 0 }}>
                The MacBook costs <b>{inr(84990 - 59990)} more</b> on day one, but because it holds its value, it ends up costing{" "}
                <b className={mac.perYear < hp.perYear ? "cheaper" : "dearer"}>{inr(Math.abs(hp.perYear - mac.perYear))}/yr {mac.perYear < hp.perYear ? "less" : "more"}</b> to own.{" "}
                <a href="/report?id=hp-15-i5">See the full report →</a>
              </p>
            </div>
            <div className="card">
              <div className="k">Fridges · 10-year life, ₹8/unit</div>
              <div className="alt"><div><b>LG 242 L, 3-star</b><div className="note">{inr(25990)} to buy · {inr(f3.electricity)} electricity</div></div><div className="per">{inr(f3.perYear)}<span className="note">/yr</span></div></div>
              <div className="alt"><div><b>Typical 240 L, 5-star</b><div className="note">{inr(31000)} to buy · {inr(f5.electricity)} electricity</div></div><div className="per">{inr(f5.perYear)}<span className="note">/yr</span></div></div>
              <p className="small" style={{ marginBottom: 0 }}>
                The 5-star costs ₹5,010 more upfront, but saves <b>{inr(f3.electricity - f5.electricity)}</b> in electricity over 10 years.{" "}
                <a href="/report?id=lg-fridge-242-3star">See the full report →</a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2>One tool for the whole time you own it.</h2>
          <div className="grid3">
            <div className="card">
              <div className="step-num">1</div>
              <h3>Before you buy</h3>
              <p className="muted small">Real cost per year, resale value timeline, repair costs, electricity bill, fake-discount check, and whether a newer model is coming.</p>
            </div>
            <div className="card">
              <div className="step-num">2</div>
              <h3>While you own it</h3>
              <p className="muted small">Save it to your Vault. We remind you before the return window closes and before the warranty runs out.</p>
            </div>
            <div className="card">
              <div className="step-num">3</div>
              <h3>When you sell</h3>
              <p className="muted small">“Sell in the next 6 weeks: the new model launches soon and your phone's resale will drop.” Nobody else tells you this.</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 24, flexWrap: "wrap" }}>
            <a className="btn" href="/vault?demo=1">See a demo Vault</a>
            <a className="btn secondary" href="/extension">Get the Chrome extension</a>
          </div>
        </div>
      </section>
    </main>
  );
}
