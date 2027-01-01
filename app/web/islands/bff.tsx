import { useEffect, useState } from "react";

type Health = {
  status: string;
  version: string;
  uptimeSeconds: number;
};

type Metrics = {
  renderer: { renders: number; recycles: number };
  cache: { hits: number; misses: number };
};

export default function Bff() {
  const [health, setHealth] = useState<Health | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [healthResponse, metricsResponse] = await Promise.all([
          fetch("/api/health"),
          fetch("/api/metrics"),
        ]);

        if (!healthResponse.ok || !metricsResponse.ok) {
          throw new Error(`HTTP ${healthResponse.status}/${metricsResponse.status}`);
        }

        const [nextHealth, nextMetrics] = await Promise.all([
          healthResponse.json(),
          metricsResponse.json(),
        ]);

        if (!active) {
          return;
        }

        setHealth(nextHealth as Health);
        setMetrics(nextMetrics as Metrics);
      } catch (caught) {
        if (active) {
          setError(caught instanceof Error ? caught.message : String(caught));
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <p className="api-state api-state--error" role="alert">
        Native API unavailable ({error}). Start the app and refresh.
      </p>
    );
  }

  if (!health || !metrics) {
    return <p className="api-state">Checking native Axum endpoints…</p>;
  }

  return (
    <div className="api-panel" data-vrt-mask="">
      <div className="api-panel__row">
        <div>
          <code className="api-panel__path">GET /api/health</code>
          <p className="api-panel__desc">Native Axum handler — no V8, no renderer.</p>
        </div>
        <span className="api-panel__status">
          <span aria-hidden="true" className="api-panel__dot" />
          {health.status}
        </span>
      </div>
      <dl className="api-panel__stats">
        <div>
          <dt>app version</dt>
          <dd>v{health.version}</dd>
        </div>
        <div>
          <dt>uptime</dt>
          <dd>{health.uptimeSeconds}s</dd>
        </div>
        <div>
          <dt>renders</dt>
          <dd>{metrics.renderer.renders}</dd>
        </div>
        <div>
          <dt>cache hits</dt>
          <dd>{metrics.cache.hits}</dd>
        </div>
      </dl>
      <p className="api-panel__note">
        The island called <code>/api/health</code> and <code>/api/metrics</code> after hydration.
        Their counters are live.
      </p>
    </div>
  );
}
