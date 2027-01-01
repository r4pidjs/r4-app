import type { ReactNode } from "react";

/*
 * Hand-drawn SVG explainers for the small set of ideas that are easier to see
 * than to read. They use the page palette, scale with the text, and carry a
 * visible caption plus an accessible label. No external image or font asset.
 */

function Diagram({
  label,
  caption,
  children,
}: {
  label: string;
  caption: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className="diagram">
      <p className="diagram__hint">Scroll sideways to see the whole diagram.</p>
      <div
        className="diagram__scroll"
        role="group"
        aria-label={label + " (scrollable on small screens)"}
        tabIndex={0}
      >
        <svg role="img" aria-label={label} viewBox="0 0 960 360">
          {children}
        </svg>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Arrow({ id, d, accent = false, dashed = false }: { id: string; d: string; accent?: boolean; dashed?: boolean }) {
  return (
    <path
      className={"dg-arrow" + (accent ? " dg-arrow--accent" : "") + (dashed ? " dg-arrow--dashed" : "")}
      d={d}
      markerEnd={"url(#" + id + ")"}
    />
  );
}

function ArrowDefs({ id, accent }: { id: string; accent?: boolean }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill={accent ? "var(--accent)" : "var(--muted)"} />
      </marker>
    </defs>
  );
}

export function ScaleDiagram() {
  return (
    <Diagram
      label="r4 scaling architecture: one Rust process runs Tokio's multi-threaded async runtime for HTTP and I/O, which feeds Axum handlers. HTML misses enter a bounded queue and render on N V8 isolate lanes, where N is R4_RENDER_WORKERS and each lane is one OS thread with one isolate. Native JSON, assets and cache hits bypass V8. The ISR cache, asset server and V8 platform are shared in the same process."
      caption={<>Tokio gives r4 <strong>Node-style async concurrency</strong> on a multi-threaded Rust runtime: waiting on I/O costs no thread. CPU-bound React rendering scales across <strong>N V8 isolate lanes</strong> (N = <code>R4_RENDER_WORKERS</code>), each one OS thread with one isolate. Lanes, cache and assets live in one process.</>}
    >
      <ArrowDefs id="sd-arrow" />
      <ArrowDefs id="sd-arrow-accent" accent />

      <text x="28" y="29" className="dg-mono">01 — ASYNC HTTP</text>
      <text x="254" y="29" className="dg-mono">02 — ROUTE + CACHE</text>
      <text x="538" y="29" className="dg-mono">03 — RENDER POOL</text>

      <rect x="24" y="42" width="204" height="198" rx="6" className="dg-box" />
      <text x="44" y="68" className="dg-title">Tokio runtime</text>
      <text x="44" y="86" className="dg-small">multi-thread async workers</text>
      {["req A · body I/O", "req B · timer", "req C · cache I/O"].map((label, index) => (
        <g key={label}>
          <rect x="44" y={99 + index * 29} width="164" height="24" rx="3" className="dg-request" />
          <text x="56" y={116 + index * 29} className="dg-code">{label}</text>
        </g>
      ))}
      <text x="44" y="203" className="dg-small">Many in-flight tasks.</text>
      <text x="44" y="219" className="dg-small">Awaiting I/O parks no thread.</text>

      <Arrow id="sd-arrow" d="M230 124 H252" />
      <Arrow id="sd-arrow-accent" d="M512 124 H536" accent />

      <rect x="254" y="42" width="256" height="198" rx="6" className="dg-box" />
      <text x="274" y="68" className="dg-title">Axum route</text>
      <text x="274" y="86" className="dg-small">limits · CSP · cache · session</text>
      <rect x="274" y="99" width="216" height="44" rx="5" className="dg-box dg-box--accent" />
      <text x="286" y="118" className="dg-label">HTML miss → render job</text>
      <text x="286" y="134" className="dg-code">queue cap · deadline · least-loaded</text>
      <rect x="274" y="153" width="216" height="42" rx="5" className="dg-box" />
      <text x="286" y="172" className="dg-label">JSON · static · cache hit</text>
      <text x="286" y="188" className="dg-code">response without V8</text>
      <text x="274" y="219" className="dg-small">Rust handlers stay off the pool.</text>

      <rect x="538" y="42" width="398" height="198" rx="6" className="dg-box" />
      <text x="558" y="68" className="dg-title">V8 isolate lanes</text>
      <text x="916" y="68" textAnchor="end" className="dg-code">N = R4_RENDER_WORKERS</text>
      <text x="558" y="86" className="dg-small">one OS thread + one isolate per lane</text>
      {[0, 1, 2].map(index => (
        <g key={index}>
          <rect x="558" y={95 + index * 25} width="360" height="22" rx="3" className="dg-request" />
          <text x="570" y={110 + index * 25} className="dg-code">Lane 0{index + 1}</text>
          <text x="634" y={110 + index * 25} className="dg-code">React 19 render</text>
          <rect x="806" y={103 + index * 25} width="98" height="6" rx="2" className="dg-meter" />
          <rect x="806" y={103 + index * 25} width={[84, 56, 95][index]} height="6" rx="2" className="dg-meter dg-meter--filled" />
        </g>
      ))}
      <rect x="558" y="170" width="360" height="22" rx="3" className="dg-request" strokeDasharray="4 4" />
      <text x="570" y="185" className="dg-code">Lane N</text>
      <text x="634" y="185" className="dg-code">one more OS thread + isolate</text>
      <text x="558" y="216" className="dg-small">least-loaded lane · bounded queue · deadline · watchdog</text>

      <rect x="24" y="250" width="912" height="55" rx="6" className="dg-box" />
      <text x="44" y="271" className="dg-label">Shared in the same Rust process</text>
      <text x="44" y="290" className="dg-small">ISR cache (L1 + optional Redis L2) · AssetServer · route manifest · RPC/session state · one V8 platform</text>

      <text x="28" y="324" className="dg-small">Scale up: N follows R4_RENDER_WORKERS (this app: the available CPU budget). Scale out: more processes behind a proxy.</text>
      <text x="28" y="345" className="dg-small">Native JSON, assets and cache hits bypass V8. I/O waits happen in Tokio, not inside a render lane.</text>
    </Diagram>
  );
}

export function RequestFlowDiagram() {
  return (
    <Diagram
      label="r4 request flow: Axum handles the request, one of N V8 isolate lanes renders React, and the browser hydrates only marked islands. Native Axum APIs answer JSON without entering V8."
      caption={<>One HTTP request crosses three boundaries. <strong>Rust owns HTTP</strong>, <strong>V8 renders React</strong>, and the browser only hydrates marked islands. Native APIs can answer without touching V8.</>}
    >
      <ArrowDefs id="rf-arrow" />
      <ArrowDefs id="rf-arrow-accent" accent />
      <text x="28" y="34" className="dg-mono">01 — HTTP</text>
      <text x="350" y="34" className="dg-mono">02 — RENDER</text>
      <text x="671" y="34" className="dg-mono">03 — BROWSER</text>

      <rect x="24" y="50" width="256" height="140" rx="6" className="dg-box" />
      <text x="44" y="84" className="dg-title">Axum + Tokio</text>
      <text x="44" y="109" className="dg-small">Rust owns the request</text>
      <text x="44" y="144" className="dg-label">route · auth · cache</text>
      <text x="44" y="164" className="dg-label">limits · headers</text>

      <Arrow id="rf-arrow" d="M280 120 H344" />

      <rect x="350" y="50" width="256" height="140" rx="6" className="dg-box dg-box--accent" />
      <text x="370" y="84" className="dg-title">N V8 isolate lanes</text>
      <text x="370" y="109" className="dg-small">React 19 renders HTML</text>
      <text x="370" y="144" className="dg-label">queues · deadlines</text>
      <text x="370" y="164" className="dg-label">buffered or streamed</text>

      <Arrow id="rf-arrow-accent" d="M606 120 H670" accent />

      <rect x="676" y="50" width="260" height="140" rx="6" className="dg-box" />
      <text x="696" y="84" className="dg-title">HTML + islands</text>
      <text x="696" y="109" className="dg-small">HTML router swaps pages</text>
      <text x="696" y="144" className="dg-label">marked islands hydrate</text>
      <text x="696" y="164" className="dg-label">no island → no React JS</text>

      <path className="dg-arrow dg-arrow--dashed" d="M152 190 V252 H806 V194" markerEnd="url(#rf-arrow)" />
      <rect x="309" y="237" width="354" height="28" rx="4" className="dg-chip" />
      <text x="486" y="256" textAnchor="middle" className="dg-small">Native BFF + RPC: Axum answers JSON directly</text>

      <text x="28" y="321" className="dg-small">No Node server in the request path. No React download without an island.</text>
    </Diagram>
  );
}

export function IslandBoundaryDiagram() {
  return (
    <Diagram
      label="Comparison of an island-free page and a page with islands. An island-free page ships HTML, CSS and the small router only. A page with islands ships the same page plus only the marked island modules and the shared React vendor."
      caption={<>A page is HTML first. Only the marked regions hydrate, and each loads independently. <strong>No island marker means no React download at all.</strong></>}
    >
      <text x="28" y="32" className="dg-mono">ISLAND-FREE PAGE</text>
      <text x="504" y="32" className="dg-mono">PAGE WITH ISLANDS</text>

      <rect x="24" y="48" width="426" height="244" rx="6" className="dg-box" />
      <rect x="500" y="48" width="436" height="244" rx="6" className="dg-box" />

      <rect x="48" y="70" width="378" height="22" rx="3" className="dg-skeleton dg-skeleton--strong" />
      <rect x="48" y="104" width="256" height="8" rx="2" className="dg-skeleton" />
      <rect x="48" y="120" width="300" height="8" rx="2" className="dg-skeleton" />
      <rect x="48" y="136" width="220" height="8" rx="2" className="dg-skeleton" />
      <rect x="48" y="170" width="174" height="44" rx="4" className="dg-skeleton" />
      <rect x="236" y="170" width="174" height="44" rx="4" className="dg-skeleton" />
      <text x="48" y="262" className="dg-label">HTML · CSS · HTML router</text>
      <text x="412" y="262" textAnchor="end" className="dg-label dg-label--accent">0 React JS</text>

      <rect x="524" y="70" width="388" height="22" rx="3" className="dg-skeleton dg-skeleton--strong" />
      <rect x="524" y="104" width="250" height="8" rx="2" className="dg-skeleton" />
      <rect x="524" y="120" width="296" height="8" rx="2" className="dg-skeleton" />
      <rect x="524" y="160" width="174" height="54" rx="4" className="dg-island" />
      <text x="611" y="183" textAnchor="middle" className="dg-label dg-label--accent">counter island</text>
      <text x="611" y="201" textAnchor="middle" className="dg-small">hydrates here</text>
      <rect x="720" y="160" width="174" height="54" rx="4" className="dg-island" />
      <text x="807" y="183" textAnchor="middle" className="dg-label dg-label--accent">greet island</text>
      <text x="807" y="201" textAnchor="middle" className="dg-small">hydrates here</text>
      <text x="524" y="262" className="dg-label">Same HTML + CSS + router</text>
      <text x="900" y="262" textAnchor="end" className="dg-label dg-label--accent">2 islands → JS</text>

      <text x="28" y="330" className="dg-small">The browser fetches React and only the island modules present in the markup. Nothing else enters the bundle.</text>
    </Diagram>
  );
}

export function RenderLanesDiagram() {
  return (
    <Diagram
      label="Render queue and N V8 isolate lanes, where N is R4_RENDER_WORKERS. Requests queue for a lane; each lane has a deadline and watchdog; rendered output is returned as a string or as a stream with backpressure."
      caption={<>HTML work goes through a bounded queue and a pool of N V8 isolate lanes (N = <code>R4_RENDER_WORKERS</code>). A native Axum handler that returns JSON never enters this pool.</>}
    >
      <ArrowDefs id="rl-arrow" />
      <text x="28" y="34" className="dg-mono">QUEUE</text>
      <text x="272" y="34" className="dg-mono">V8 ISOLATE LANES · N = R4_RENDER_WORKERS</text>
      <text x="728" y="34" className="dg-mono">OUTPUT</text>
      <rect x="24" y="50" width="184" height="190" rx="6" className="dg-box" />
      <text x="44" y="82" className="dg-label">Rendered requests</text>
      {["/cart", "/docs", "/demo", "/why"].map((label, index) => (
        <g key={label}>
          <rect x="44" y={100 + index * 32} width="144" height="24" rx="3" className="dg-request" />
          <text x="56" y={117 + index * 32} className="dg-code">GET {label}</text>
        </g>
      ))}

      {[0, 1, 2].map(index => (
        <g key={index}>
          <rect x="270" y={50 + index * 66} width="398" height="54" rx="6" className="dg-box" />
          <text x="290" y={72 + index * 66} className="dg-label">Lane {String(index + 1).padStart(2, "0")}</text>
          <text x="370" y={72 + index * 66} className="dg-title">React 19 render</text>
          <rect x="290" y={84 + index * 66} width="358" height="7" rx="2" className="dg-meter" />
          <rect x="290" y={84 + index * 66} width={index === 1 ? 228 : 150} height="7" rx="2" className="dg-meter dg-meter--filled" />
        </g>
      ))}
      <text x="270" y="267" className="dg-small">bounded queue · deadline per request · watchdog</text>

      <Arrow id="rl-arrow" d="M208 130 H262" />
      <Arrow id="rl-arrow" d="M668 124 H718" />
      <Arrow id="rl-arrow" d="M668 190 H718" />

      <rect x="724" y="50" width="212" height="100" rx="6" className="dg-box" />
      <text x="744" y="82" className="dg-title">HTML string</text>
      <text x="744" y="104" className="dg-small">buffered response</text>
      <rect x="724" y="164" width="212" height="100" rx="6" className="dg-box" />
      <text x="744" y="196" className="dg-title">HTML chunks</text>
      <text x="744" y="218" className="dg-small">stream + backpressure</text>

      <text x="28" y="304" className="dg-small">Axum enters the pool only when a route needs React. Static assets, health checks and native APIs bypass V8.</text>
      <text x="28" y="326" className="dg-small">Each lane is one OS thread with one isolate. N = R4_RENDER_WORKERS (default: available CPU budget); failed lanes recycle.</text>
    </Diagram>
  );
}

export function CacheLifecycleDiagram() {
  return (
    <Diagram
      label="Cache-Control timeline with fresh, stale and expired states. Fresh serves the cached HTML. Stale serves stale HTML and triggers one background refresh per key. Expired renders React, stores the result and responds."
      caption={<>A public <code>Cache-Control</code> header opts a page into ISR. While <strong>fresh</strong> it is a cache hit; while <strong>stale</strong> it returns immediately and one request refreshes it; a <strong>miss</strong> renders React.</>}
    >
      <defs>
        <marker id="cl-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <text x="28" y="32" className="dg-mono">CACHE-CONTROL: PUBLIC, MAX-AGE=60, STALE-WHILE-REVALIDATE=300</text>
      <rect x="24" y="58" width="140" height="72" rx="4" className="dg-segment dg-segment--fresh" />
      <text x="94" y="90" textAnchor="middle" className="dg-title dg-title--invert">fresh</text>
      <text x="94" y="110" textAnchor="middle" className="dg-small dg-small--invert">hit</text>

      <rect x="172" y="58" width="392" height="72" rx="4" className="dg-segment dg-segment--stale" />
      <text x="368" y="90" textAnchor="middle" className="dg-title dg-title--accent">stale</text>
      <text x="368" y="110" textAnchor="middle" className="dg-small">serve stale · one background refresh</text>

      <rect x="572" y="58" width="364" height="72" rx="4" className="dg-segment dg-segment--expired" />
      <text x="754" y="90" textAnchor="middle" className="dg-title">expired</text>
      <text x="754" y="110" textAnchor="middle" className="dg-small">miss → render React</text>

      <text x="24" y="156" className="dg-small">0 s</text>
      <text x="172" y="156" className="dg-small">max-age</text>
      <text x="572" y="156" className="dg-small">max-age + stale-while-revalidate</text>
      <text x="936" y="156" textAnchor="end" className="dg-small">time →</text>

      <rect x="24" y="190" width="270" height="94" rx="6" className="dg-box" />
      <text x="46" y="220" className="dg-title">L1 · process memory</text>
      <text x="46" y="245" className="dg-small">always on; per-process entry budget</text>
      <text x="46" y="263" className="dg-small">keys · tags · one refresh per key</text>

      <Arrow id="cl-arrow" d="M294 237 H344" />
      <rect x="350" y="190" width="270" height="94" rx="6" className="dg-box" />
      <text x="372" y="220" className="dg-title">L2 · Redis (optional)</text>
      <text x="372" y="245" className="dg-small">shared across instances</text>
      <text x="372" y="263" className="dg-small">still an HTTP cache, not a database</text>

      <text x="652" y="226" className="dg-small">Purge by <tspan className="dg-code">key</tspan> or <tspan className="dg-code">tag</tspan>.</text>
      <text x="652" y="248" className="dg-small">Set <tspan className="dg-code">Cache-Control: no-store</tspan> to stay out.</text>
      <text x="652" y="270" className="dg-small">Public and private responses obey HTTP semantics.</text>
    </Diagram>
  );
}

export function RpcPipelineDiagram() {
  return (
    <Diagram
      label="Typed RPC pipeline: a Rust #[rpc] function and its input and output types go through ts-rs typegen to generated TypeScript types and client. The browser posts JSON to /_rpc and receives a typed ok or error envelope."
      caption={<>The Rust function is the contract. Typegen writes the TypeScript types and client; the browser sends JSON over plain HTTP. <strong>No hand-written types and no private protocol.</strong></>}
    >
      <ArrowDefs id="rp-arrow" />
      <text x="24" y="30" className="dg-mono">01 — DEFINE IN RUST</text>
      <text x="258" y="30" className="dg-mono">02 — TYPEGEN</text>
      <text x="468" y="30" className="dg-mono">03 — CALL IN TS</text>
      <text x="708" y="30" className="dg-mono">04 — POST JSON</text>

      <rect x="24" y="44" width="202" height="150" rx="6" className="dg-box" />
      <text x="42" y="76" className="dg-title">Rust types</text>
      <text x="42" y="102" className="dg-code">GreetInput</text>
      <text x="42" y="125" className="dg-code">GreetOutput</text>
      <text x="42" y="154" className="dg-code dg-code--accent">{'#[rpc("bff.greet")]'}</text>
      <text x="42" y="178" className="dg-small">fn greet(input: GreetInput)</text>

      <Arrow id="rp-arrow" d="M226 112 H250" />
      <rect x="256" y="44" width="180" height="150" rx="6" className="dg-box" />
      <text x="274" y="76" className="dg-title">ts-rs</text>
      <text x="274" y="102" className="dg-code">GreetInput.ts</text>
      <text x="274" y="125" className="dg-code">GreetOutput.ts</text>
      <text x="274" y="154" className="dg-small">generated during build</text>
      <text x="274" y="174" className="dg-small">one contract, two languages</text>

      <Arrow id="rp-arrow" d="M436 112 H462" />
      <rect x="466" y="44" width="204" height="150" rx="6" className="dg-box dg-box--accent" />
      <text x="484" y="76" className="dg-title">Generated client</text>
      <text x="484" y="104" className="dg-code dg-code--accent">rpc.bff.greet(input)</text>
      <text x="484" y="132" className="dg-small">returns a typed result</text>
      <text x="484" y="152" className="dg-small">ok → data</text>
      <text x="484" y="170" className="dg-small">fail → typed error</text>

      <Arrow id="rp-arrow" d="M670 112 H706" />
      <rect x="710" y="44" width="226" height="150" rx="6" className="dg-box" />
      <text x="728" y="76" className="dg-title">Browser → Axum</text>
      <text x="728" y="104" className="dg-code">POST /_rpc/bff.greet</text>
      <text x="728" y="134" className="dg-code">content-type: application/json</text>
      <text x="728" y="162" className="dg-small">same-origin · JSON body</text>
      <text x="728" y="180" className="dg-small">access checked before the handler</text>

      <rect x="24" y="222" width="570" height="102" rx="6" className="dg-box" />
      <text x="42" y="248" className="dg-mono">HTTP 200 — SUCCESS</text>
      <text x="42" y="272" className="dg-code">{'{"ok":true,"data":{"message":"Hello, Ada","timestamp":…}}'}</text>
      <text x="42" y="302" className="dg-small">Validation failures use the same envelope with <tspan className="dg-code">ok: false</tspan>.</text>

      <rect x="612" y="222" width="324" height="102" rx="6" className="dg-box dg-box--accent" />
      <text x="630" y="250" className="dg-small">A failed check is still JSON:</text>
      <text x="630" y="276" className="dg-code">HTTP 400</text>
      <text x="630" y="298" className="dg-code">code: bad_request</text>

      <text x="24" y="348" className="dg-small">Change the Rust signature, regenerate, and the TypeScript client changes with it.</text>
    </Diagram>
  );
}

export function AssetPipelineDiagram() {
  return (
    <Diagram
      label="Asset pipeline: app/web files go through Oxc, Lightning CSS and Rolldown, then a public allowlist publishes fingerprinted files and an import map to the browser cache."
      caption={<>TypeScript, CSS and bundles are built in process. An allowlist decides what is public; production files get content fingerprints and an import map.</>}
    >
      <ArrowDefs id="ap-arrow" />
      <text x="24" y="32" className="dg-mono">SOURCE</text>
      <text x="210" y="32" className="dg-mono">TRANSFORM</text>
      <text x="432" y="32" className="dg-mono">PUBLISH</text>
      <text x="670" y="32" className="dg-mono">BROWSER</text>

      <rect x="24" y="48" width="154" height="172" rx="6" className="dg-box" />
      <text x="42" y="82" className="dg-title">app/web</text>
      <text x="42" y="110" className="dg-code">*.tsx</text>
      <text x="42" y="134" className="dg-code">*.css</text>
      <text x="42" y="158" className="dg-code">server.jsx</text>
      <text x="42" y="192" className="dg-small">plus app/static</text>

      <Arrow id="ap-arrow" d="M180 135 H202" />
      <rect x="208" y="48" width="194" height="172" rx="6" className="dg-box" />
      <text x="226" y="82" className="dg-title">In-process tools</text>
      <text x="226" y="111" className="dg-code">Oxc</text>
      <text x="226" y="134" className="dg-code">Lightning CSS</text>
      <text x="226" y="157" className="dg-code">Rolldown</text>
      <text x="226" y="195" className="dg-small">no Vite dev server</text>

      <Arrow id="ap-arrow" d="M404 135 H426" />
      <rect x="432" y="48" width="196" height="172" rx="6" className="dg-box dg-box--accent" />
      <text x="450" y="82" className="dg-title">Import map</text>
      <text x="450" y="110" className="dg-code">style.ead7…css</text>
      <text x="450" y="134" className="dg-code">counter.ac2d…js</text>
      <text x="450" y="158" className="dg-code">vendor.0578…js</text>
      <text x="450" y="195" className="dg-small">content fingerprints</text>

      <Arrow id="ap-arrow" d="M630 135 H658" />
      <rect x="666" y="48" width="270" height="172" rx="6" className="dg-box" />
      <text x="684" y="82" className="dg-title">Immutable cache</text>
      <text x="684" y="114" className="dg-small">One shared React vendor</text>
      <text x="684" y="140" className="dg-small">Only the islands on this page</text>
      <text x="684" y="166" className="dg-small">HTML router reloads page roots</text>
      <text x="684" y="192" className="dg-small">No island → no React request</text>

      <rect x="24" y="252" width="912" height="54" rx="6" className="dg-box" />
      <text x="44" y="276" className="dg-label">PUBLIC_ASSETS allowlist</text>
      <text x="44" y="295" className="dg-small">Only declared browser files are published. Server routes, source files and the bundle stay private.</text>
    </Diagram>
  );
}

export function ResponseAnatomyDiagram() {
  return (
    <Diagram
      label="HTTP response anatomy: an optional 103 Early Hints preload, then a 200 response with cache, ETag, link and CSP headers, followed by compressed HTML and hydration in the browser."
      caption={<>Most delivery is ordinary HTTP. r4 adds a few helpers: optional Early Hints, merged <code>Link</code> headers, exact-byte ETags and a CSP hash for the import map.</>}
    >
      <ArrowDefs id="da-arrow" />
      <text x="24" y="32" className="dg-mono">BEFORE THE BODY</text>
      <rect x="24" y="48" width="260" height="60" rx="6" className="dg-box dg-box--accent" />
      <text x="42" y="76" className="dg-title dg-title--accent">103 Early Hints</text>
      <text x="42" y="96" className="dg-small">Link: preload the router + CSS</text>
      <text x="300" y="84" className="dg-small">optional · only on the first HTTP/1.1 request</text>

      <text x="24" y="146" className="dg-mono">200 OK</text>
      <rect x="24" y="162" width="594" height="170" rx="6" className="dg-box dg-box--dark" />
      <text x="44" y="190" className="dg-label dg-label--invert">HTTP/1.1 200 OK</text>
      <text x="44" y="218" className="dg-code dg-code--invert">content-type: text/html; charset=utf-8</text>
      <text x="44" y="242" className="dg-code dg-code--invert">cache-control: public, max-age=120, stale-while-revalidate=300</text>
      <text x="44" y="266" className="dg-code dg-code--invert">etag: "sha256-of-exact-bytes"</text>
      <text x="44" y="290" className="dg-code dg-code--invert">content-security-policy: script-src 'self' 'sha256-…'</text>
      <text x="44" y="314" className="dg-code dg-code--invert">link: &lt;/style&gt;; rel=preload, &lt;/router&gt;; rel=preload</text>

      <Arrow id="da-arrow" d="M622 248 H662" />
      <rect x="670" y="180" width="266" height="132" rx="6" className="dg-box" />
      <text x="690" y="214" className="dg-title">Browser</text>
      <text x="690" y="242" className="dg-small">Reuses the cache; validates ETags</text>
      <text x="690" y="266" className="dg-small">The CSP hash matches the inline map</text>
      <text x="690" y="290" className="dg-small">Hydrates only marked islands</text>
      <text x="24" y="356" className="dg-small">Compression and security headers apply to every response; no proxy adds them after the handler.</text>
    </Diagram>
  );
}
