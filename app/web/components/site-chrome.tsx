import { isPrimaryActive, PRIMARY_NAV } from "../lib/nav.js";
import { Icon } from "./icons.js";
import { A, cx, Ext } from "./ui.js";

const GITHUB_URL = "https://github.com/r4pidjs/r4";

function Brand({ className }: { className?: string }) {
  // The official r4 mark: the r4pidjs GitHub organization avatar, untouched.
  return (
    <A aria-label="r4 home" className={cx("brand", className)} href="/">
      <img alt="" height={30} src="/r4-logo.png" width={30} />
    </A>
  );
}

function ThemeToggle() {
  return (
    <button
      aria-label="Switch color theme"
      className="theme-toggle"
      data-theme-toggle=""
      type="button"
    >
      <Icon className="theme-toggle__icon theme-toggle__icon--moon" name="moon" size={16} />
      <Icon className="theme-toggle__icon theme-toggle__icon--sun" name="sun" size={16} />
    </button>
  );
}

function navCurrent(path: string, href: string): "page" | "true" | undefined {
  if (path === href) {
    return "page";
  }

  return isPrimaryActive(path, { href, label: "" }) ? "true" : undefined;
}

function PrimaryNav({ path }: { path: string }) {
  return (
    <nav aria-label="Primary" className="primary-nav">
      <ul>
        {PRIMARY_NAV.map(item => {
          const active = isPrimaryActive(path, item);

          return (
            <li key={item.href}>
              <A
                aria-current={navCurrent(path, item.href)}
                className={cx("primary-nav__link", active && "is-active")}
                href={item.href}
              >
                {item.label}
              </A>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function MobileNav({ path }: { path: string }) {
  return (
    <details className="mobile-menu">
      <summary aria-label="Open navigation menu">
        <Icon name="menu" size={22} />
      </summary>
      <nav aria-label="Mobile" className="mobile-menu__panel">
        <ul>
          {PRIMARY_NAV.map(item => (
            <li key={item.href}>
              <A
                aria-current={navCurrent(path, item.href)}
                className={cx("mobile-menu__link", isPrimaryActive(path, item) && "is-active")}
                href={item.href}
              >
                {item.label}
                <Icon name="arrow-right" size={16} />
              </A>
            </li>
          ))}
          <li>
            <A className="mobile-menu__link" href="/architecture">
              Architecture
              <Icon name="arrow-right" size={16} />
            </A>
          </li>
          <li>
            <A className="mobile-menu__link" href="/demo">
              Live demo
              <Icon name="arrow-right" size={16} />
            </A>
          </li>
        </ul>
        <div className="mobile-menu__actions">
          <A className="btn btn--primary btn--block" href="/docs/getting-started">
            Get started
          </A>
        </div>
      </nav>
    </details>
  );
}

export function SiteHeader({ path }: { path: string }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />
        <PrimaryNav path={path} />
        <div className="header-actions">
          <span className="header-version">0.0.1-alpha.5</span>
          <A className="header-cta" href="/docs/getting-started">
            Get started <Icon name="arrow-right" size={15} />
          </A>
          <ThemeToggle />
          <MobileNav path={path} />
        </div>
      </div>
    </header>
  );
}

const FOOTER_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/docs", label: "Docs" },
  { href: "/migrate", label: "Migrate" },
  { href: "/benchmarks", label: "Benchmarks" },
  { href: "/architecture", label: "Architecture" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <Brand />
          <p className="footer-tagline">
            Rust SSR for React 19. Axum owns the request; only islands hydrate in the browser.
          </p>
        </div>
        <nav aria-label="Footer" className="footer-nav">
          {FOOTER_LINKS.map(link => (
            <A href={link.href} key={link.href}>
              {link.label}
            </A>
          ))}
          <Ext href={GITHUB_URL}>GitHub</Ext>
        </nav>
      </div>
      <div className="container footer-meta">
        <p>© 2026 r4 contributors · 0.0.1-alpha.5 · alpha software for evaluation</p>
        <p className="footer-meta__links">
          <A href="/sitemap.xml">Sitemap</A>
          <A href="/llms.txt">llms.txt</A>
          <A href="/llms-full.txt">llms-full.txt</A>
        </p>
      </div>
    </footer>
  );
}
