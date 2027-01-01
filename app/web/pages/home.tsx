import { Icon } from "../components/icons.js";
import { A, ArrowLink, ButtonLink } from "../components/ui.js";
import { RequestFlowDiagram } from "../components/diagrams.js";

export type HomeProps = Record<string, never>;

const FEATURES = [
  {
    href: "/features/ssr",
    title: "React SSR without a Node server",
    body: "React 19 renders inside in-process V8 lanes, buffered or streamed, with bounded queues and a deadline per request.",
  },
  {
    href: "/features/islands",
    title: "HTML first. Islands second.",
    body: "Pages arrive as HTML with a small router. Only islands marked in the markup load React and their own module.",
  },
  {
    href: "/features/caching",
    title: "ISR that speaks HTTP",
    body: "A public Cache-Control header opts a page into memory L1 or Redis L2, with stale-while-revalidate and one refresh per key.",
  },
  {
    href: "/features/rpc",
    title: "Typed RPC, generated from Rust",
    body: "#[rpc] functions produce the TypeScript types and client. Access is checked in Rust before the handler runs.",
  },
];

const BENCH = [
  { name: "r4 · 10 workers", value: 41617, bar: "100" },
  { name: "r4 · 1 worker", value: 25928, bar: "62" },
  { name: "Remix 3", value: 13724, bar: "33" },
  { name: "Astro", value: 5795, bar: "14" },
  { name: "React Router 8", value: 3987, bar: "10" },
];

const PATHS = [
  { href: "/docs/getting-started", label: "New here", title: "Get r4 running", note: "Install, make a page, add an island and call a typed RPC." },
  { href: "/architecture", label: "Curious how it works", title: "Follow one request", note: "See where HTTP, V8, rendering and hydration meet." },
  { href: "/benchmarks", label: "Checking the claims", title: "Read the numbers", note: "Method, hardware, raw results and the limits of the test." },
  { href: "/migrate", label: "Moving an app", title: "Plan a migration", note: "What changes from Next.js, React Router, TanStack or Vite." },
];

export function Home() {
  return (
    <div className="home">
      <section className="home-hero">
        <div className="container hero-layout">
          <div className="hero-copy">
            <p className="hero-kicker">r4<span aria-hidden="true"> / </span>Rust SSR for React 19<span aria-hidden="true"> / </span>0.0.1-alpha.5</p>
            <h1>
              Render React in Rust.{" "}
              <span className="hero-title__second">Hydrate only the islands.</span>
            </h1>
            <p className="hero-lede">
              r4 is an HTTP-first framework for React 19. Axum handles routing, caching and
              responses in Rust; an in-process V8 pool renders your components to HTML. Browser
              React runs only where you mark an island.
            </p>
            <div className="hero-actions">
              <ButtonLink href="/docs/getting-started">Get started</ButtonLink>
              <ButtonLink href="/demo" variant="secondary">Try the live demo</ButtonLink>
            </div>
          </div>

          <aside className="hero-brief" aria-label="r4 at a glance">
            <p className="hero-brief__title">At a glance</p>
            <dl>
              <div>
                <dt>Request path</dt>
                <dd>Axum + Tokio, in Rust</dd>
              </div>
              <div>
                <dt>Render</dt>
                <dd>React 19 in in-process V8 lanes</dd>
              </div>
              <div>
                <dt>Browser</dt>
                <dd>HTML router; React only for marked islands</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>0.0.1-alpha.5 · evaluation preview</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <section className="home-section" aria-labelledby="how-it-works">
        <div className="container">
          <header className="section-intro">
            <p className="section-kicker">How a request works</p>
            <h2 id="how-it-works">One request. Three clear boundaries.</h2>
            <p>
              Axum owns the HTTP edge. A V8 lane runs your React component to HTML. The browser
              keeps the page as HTML and only hydrates the parts that need state.
            </p>
          </header>

          <RequestFlowDiagram />

          <p className="section-next">
            <ArrowLink href="/architecture">Follow the full request path</ArrowLink>{" "}
            <ArrowLink href="/features/ssr">How React renders inside Rust</ArrowLink>
          </p>
        </div>
      </section>

      <section className="home-section home-section--rule" aria-labelledby="what-you-get">
        <div className="container">
          <header className="section-intro section-intro--split">
            <div>
              <p className="section-kicker">What you get</p>
              <h2 id="what-you-get">Four jobs r4 takes care of.</h2>
            </div>
            <ArrowLink href="/features">All features</ArrowLink>
          </header>

          <ol className="feature-list">
            {FEATURES.map((feature, index) => (
              <li key={feature.href}>
                <A className="feature-row" href={feature.href}>
                  <span className="feature-row__num">{String(index + 1).padStart(2, "0")}</span>
                  <span className="feature-row__copy">
                    <h3>{feature.title}</h3>
                    <p>{feature.body}</p>
                  </span>
                  <span className="feature-row__more">
                    Read <Icon name="arrow-right" size={15} />
                  </span>
                </A>
              </li>
            ))}
          </ol>

          <p className="home-also">
            Also included: an in-process asset pipeline, Early Hints, strong ETags and basic
            health/metrics endpoints. <A href="/features">See the feature map</A>.
          </p>
        </div>
      </section>

      <section className="home-section home-section--rule" aria-labelledby="fit">
        <div className="container">
          <header className="section-intro">
            <p className="section-kicker">Before you commit</p>
            <h2 id="fit">An alpha with sharp edges, stated up front.</h2>
            <p>
              r4 is 0.0.1-alpha.5: the runtime is real and tested, but the API can still change.
              Here is the quick version of the trade.
            </p>
          </header>

          <div className="fit-grid">
            <div className="fit-col fit-col--yes">
              <h3>Available today</h3>
              <ul>
                <li>React 19 SSR in-process, buffered or streamed</li>
                <li>Strict islands, lazy hydration and HTML navigation</li>
                <li>ISR, stale-while-revalidate, strong ETags and CSP hashes</li>
                <li>Typed RPC, fail-closed access, sessions and CSRF</li>
                <li>Oxc, Lightning CSS, Rolldown and import maps</li>
              </ul>
            </div>
            <div className="fit-col fit-col--no">
              <h3>Not here yet</h3>
              <ul>
                <li>No React Server Components, PPR or Server Actions</li>
                <li>No HMR, Fast Refresh or app-level SSG pipeline</li>
                <li>No nested layouts or client data router</li>
                <li>No bundled database, auth UI or content layer</li>
                <li>Not a turnkey production platform</li>
              </ul>
            </div>
          </div>

          <p className="section-next">
            <ArrowLink href="/faq">Read the FAQ and limits</ArrowLink>{" "}
            <ArrowLink href="/roadmap">See what may come next</ArrowLink>
          </p>
        </div>
      </section>

      <section className="home-section home-section--rule" aria-labelledby="evidence">
        <div className="container">
          <header className="section-intro">
            <p className="section-kicker">Evidence</p>
            <h2 id="evidence">The benchmark, with its fine print.</h2>
            <p>
              Same RealWorld /cart page, same host, same harness, no page cache. This measures
              server response throughput for one app shape, not the quality of a framework.
            </p>
          </header>

          <div className="bench-home">
            <div
              className="bench-chart"
              role="img"
              aria-label="Median server responses per second: r4 with 10 workers 41,617; r4 with 1 worker 25,928; Remix 3 13,724; Astro 5,795; React Router 8 3,987."
            >
              {BENCH.map(row => (
                <div className="bench-row" key={row.name}>
                  <span className="bench-row__name">{row.name}</span>
                  <span className="bench-row__track">
                    <span className={"bench-row__bar bench-bar--" + row.bar} />
                  </span>
                  <span className="bench-row__value">{row.value.toLocaleString("en-US")}</span>
                </div>
              ))}
              <p className="bench-chart__unit">median responses per second · higher is better</p>
            </div>
            <dl className="bench-facts">
              <div><dt>Host</dt><dd>Apple M1 Max · 10 cores · 64 GB</dd></div>
              <div><dt>Client</dt><dd>oha 1.17.0 · 32 connections · 10 s</dd></div>
              <div><dt>Measured</dt><dd>2026-12-28 · Asia/Singapore</dd></div>
            </dl>
          </div>

          <p className="section-next">
            <ArrowLink href="/benchmarks">Method, raw results and caveats</ArrowLink>
          </p>
        </div>
      </section>

      <section className="home-section home-section--rule" aria-labelledby="start-here">
        <div className="container">
          <header className="section-intro">
            <p className="section-kicker">Start here</p>
            <h2 id="start-here">Pick the path that matches your question.</h2>
          </header>

          <div className="start-grid">
            {PATHS.map(path => (
              <A className="start-link" href={path.href} key={path.href}>
                <span className="start-link__label">{path.label}</span>
                <h3>{path.title}</h3>
                <p>{path.note}</p>
                <span className="start-link__arrow" aria-hidden="true">
                  <Icon name="arrow-right" size={17} />
                </span>
              </A>
            ))}
          </div>

          <p className="home-llms">
            Reading as an agent or prefer plain text? Start with <A href="/llms.txt">llms.txt</A>,
            or read <A href="/llms-full.txt">the full text guide</A>.
          </p>
        </div>
      </section>
    </div>
  );
}