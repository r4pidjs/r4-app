import { A, ButtonLink } from "../components/ui.js";

export type NotFoundProps = {
  path: string;
};

const SUGGESTIONS = [
  { href: "/docs/getting-started", label: "Get started" },
  { href: "/features", label: "Explore features" },
  { href: "/architecture", label: "Read the architecture" },
  { href: "/migrate", label: "Plan a migration" },
];

export function NotFound({ path }: NotFoundProps) {
  return (
    <div className="not-found">
      <div className="container not-found__inner">
        <div className="not-found__code" aria-hidden="true">
          404
        </div>
        <div className="not-found__copy">
          <h1>That path is not in the manifest.</h1>
          <p className="lede">
            Nothing is routed at <code>{path}</code>. r4 routes are explicit; if a page is not
            declared, it does not exist.
          </p>
          <div className="not-found__actions">
            <ButtonLink href="/">Back home</ButtonLink>
            <ButtonLink href="/docs" variant="secondary">Browse the docs</ButtonLink>
          </div>
        </div>
      </div>
      <nav className="container not-found__links" aria-label="Useful pages">
        {SUGGESTIONS.map(item => (
          <A href={item.href} key={item.href}>{item.label}</A>
        ))}
      </nav>
    </div>
  );
}
