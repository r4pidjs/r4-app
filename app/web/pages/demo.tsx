import { Island } from "../island.jsx";
import { ArrowLink } from "../components/ui.js";

export type DemoProps = Record<string, never>;

export function Demo() {
  return (
    <div className="demo-page">
      <div className="container">
        <header className="demo-head">
          <p className="hero-kicker">Live demo</p>
          <h1>Three islands. Everything else is HTML.</h1>
          <p className="lede">
            The page arrives from Rust as HTML. Only the three marked regions below load React
            and become interactive; the document, styling and navigation do not.
          </p>
        </header>

        <div className="demo-grid">
          <section className="demo-card" aria-labelledby="demo-counter-title">
            <div className="demo-card__head">
              <span className="demo-card__num">01</span>
              <h2 id="demo-counter-title">Local state, isolated</h2>
              <code>web/islands/counter.tsx</code>
            </div>
            <p className="demo-card__lede">
              A server-rendered zero becomes a live counter when this island hydrates. Its state
              stays in this component.
            </p>
            <div className="demo-card__island">
              <Island name="counter" props={{ start: 0 }} />
            </div>
          </section>

          <section className="demo-card" aria-labelledby="demo-rpc-title">
            <div className="demo-card__head">
              <span className="demo-card__num">02</span>
              <h2 id="demo-rpc-title">A typed RPC call</h2>
              <code>web/islands/greet.tsx</code>
            </div>
            <p className="demo-card__lede">
              The form calls the generated client. Rust validates the name and returns a typed
              result over ordinary JSON.
            </p>
            <div className="demo-card__island">
              <Island name="greet" />
            </div>
          </section>

          <section className="demo-card demo-card--wide" aria-labelledby="demo-bff-title">
            <div className="demo-card__head">
              <span className="demo-card__num">03</span>
              <h2 id="demo-bff-title">Native APIs beside the renderer</h2>
              <code>web/islands/bff.tsx</code>
            </div>
            <div className="demo-card__columns">
              <div>
                <p className="demo-card__lede">
                  After hydration, this panel reads two plain Axum endpoints:{" "}
                  <code>/api/health</code> and <code>/api/metrics</code>. They answer JSON in the
                  same process and never enter V8.
                </p>
                <p className="demo-card__note">
                  Open the network panel to see the difference between this native response and
                  the RPC call above.
                </p>
              </div>
              <div className="demo-card__island demo-card__island--api">
                <Island name="bff" />
              </div>
            </div>
          </section>
        </div>

        <div className="demo-foot">
          <p>The other pages on this site load zero React modules. This one loads three islands and one shared vendor.</p>
          <ArrowLink href="/features/islands">How islands work</ArrowLink>
        </div>
      </div>
    </div>
  );
}
