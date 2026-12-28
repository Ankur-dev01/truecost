import SearchBox from "../../components/SearchBox";
import { HEROES, COMPARATORS } from "../../lib/heroes";
import { realCost, normalize, inr, resaleValue } from "../../lib/calc";
import Gauge from "../../components/Gauge";

const chips = [
  ["MacBook Air M4", "macbook-air-m4"],
  ["HP 15 i5", "hp-15-i5"],
  ["Galaxy S26", "galaxy-s26"],
  ["iPhone 17", "iphone-17"],
  ["LG 242 L fridge", "lg-fridge-242-3star"],
];

function Duel({ rows, color }) {
  const max = Math.max(...rows.map((r) => r.per));
  return (
    <div className="duel">
      {rows.map((r) => (
        <div className="duel-row" key={r.name}>
          <div>
            <div className="name">{r.name}</div>
            <div className="sub">{r.sub}</div>
          </div>
          <div className="per num">{inr(r.per)}<small> a year</small></div>
          <div className="bar"><i style={{ width: `${(r.per / max) * 100}%`, background: r.best ? "var(--lime)" : color }} /></div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const macN = normalize(HEROES.find((h) => h.id === "macbook-air-m4"));
  const mac = realCost(macN, { years: 3 });
  const hp = realCost(normalize(HEROES.find((h) => h.id === "hp-15-i5")), { years: 3 });
  const f3 = realCost(normalize(HEROES.find((h) => h.id === "lg-fridge-242-3star")), { tariff: 8 });
  const f5 = realCost(normalize(COMPARATORS["fridge-5star-typical"]), { tariff: 8 });
  const macWins = mac.perYear < hp.perYear;
  const f5Wins = f5.perYear < f3.perYear;

  return (
    <main>
      <section className="hero" id="check">
        <div className="container hero-grid">
          <div>
          <h1>The price tag is only the first payment.</h1>
          <p className="lead">
            Before you buy a laptop, phone, TV or appliance, see what it will cost you over the years you own it: resale value,
            repairs, the electricity bill, and whether a newer model is about to make it cheaper.
          </p>
          <SearchBox />
          <div className="try">
            <span>Try a checked product</span>
            {chips.map(([label, id]) => <a key={id} className="chip" href={`/report?id=${id}`}>{label}</a>)}
          </div>
          </div>
          <a className="hero-card" href="/report?id=macbook-air-m4" aria-label="Open the MacBook Air M4 report">
            <div className="hc-top"><span>MacBook Air M4</span><span className="num">{inr(84990)}</span></div>
            <div className="gaugewrap">
              <Gauge value={(resaleValue(macN, 3) / 84990) * 100} />
              <div className="pct num">{Math.round((resaleValue(macN, 3) / 84990) * 100)}%</div>
              <div className="cap">comes back if you sell it after 3 years</div>
            </div>
            <div className="ledger">
              <div className="row"><span>You pay</span><span>{inr(84990)}</span></div>
              <div className="row"><span>You get back</span><span>− {inr(mac.resale)}</span></div>
              <div className="row"><span>Likely repairs</span><span>+ {inr(mac.repairs)}</span></div>
              <div className="row total"><span>Real cost</span><span>{inr(mac.perYear)} a year</span></div>
            </div>
          </a>
        </div>
      </section>

      <section className="container">
        <div className="compare">
          <div className="board">
            <h2>Two laptops, kept for three years</h2>
            <p className="muted" style={{ margin: 0 }}>What you pay, minus what you sell it for, plus likely repairs.</p>
            <Duel color="var(--faint)" rows={[
              { name: "HP 15 with Core i5", sub: `${inr(59990)} to buy`, per: hp.perYear, best: !macWins },
              { name: "MacBook Air M4", sub: `${inr(84990)} to buy`, per: mac.perYear, best: macWins },
            ]} />
            <p className="verdict">
              The MacBook costs <b>{inr(25000)} more</b> on day one. It keeps its value so well that owning it works out{" "}
              <b className={macWins ? "cheaper" : "dearer"}>{inr(Math.abs(hp.perYear - mac.perYear))} {macWins ? "cheaper" : "dearer"} every year</b>.{" "}
              <a href="/report?id=hp-15-i5">See the HP report</a>
            </p>
          </div>
          <div className="board">
            <h2>Two fridges, over ten years</h2>
            <p className="muted" style={{ margin: 0 }}>Price plus electricity at ₹8 a unit, plus likely repairs.</p>
            <Duel color="var(--faint)" rows={[
              { name: "LG 242 L, 3-star", sub: `${inr(25990)} to buy, ${inr(f3.electricity)} in electricity`, per: f3.perYear, best: !f5Wins },
              { name: "Typical 240 L, 5-star", sub: `${inr(31000)} to buy, ${inr(f5.electricity)} in electricity`, per: f5.perYear, best: f5Wins },
            ]} />
            <p className="verdict">
              The 5-star costs <b>{inr(5010)} more</b> to buy and saves <b>{inr(f3.electricity - f5.electricity)}</b> in electricity over its life.{" "}
              <a href="/report?id=lg-fridge-242-3star">See the fridge report</a>
            </p>
          </div>
        </div>

        <div className="lifecycle">
          <div>
            <span className="pill lime">Before you buy</span>
            <h3>See the real cost</h3>
            <p>Cost per year, resale value, repair prices, electricity, whether the discount is real, and whether a newer model is close.</p>
          </div>
          <div>
            <span className="pill peri">While you own it</span>
            <h3>Never miss a deadline</h3>
            <p>Save what you bought to your Vault. We remind you before the return window and the warranty run out.</p>
          </div>
          <div>
            <span className="pill amber">When you sell</span>
            <h3>Sell before the price drops</h3>
            <p>When a new model is weeks away, we tell you to sell now, while your phone or laptop still fetches more.</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, padding: "8px 0 72px", flexWrap: "wrap" }}>
          <a className="btn" href="/vault?demo=1">Open a sample Vault</a>
          <a className="btn ghost" href="/extension">Add the extension to Chrome</a>
        </div>
      </section>
    </main>
  );
}
