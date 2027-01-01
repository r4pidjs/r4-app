import type { ReactNode } from "react";

import { flattenSection, sectionForPath, type NavLink, type NavSection } from "../lib/nav.js";
import { Icon } from "./icons.js";
import { A, cx } from "./ui.js";

export type TocItem = { id: string; label: string };

function SidebarLink({ link, path }: { link: NavLink; path: string }) {
  const active = path === link.href;

  return (
    <A
      aria-current={active ? "page" : undefined}
      className={cx("sidebar-link", active && "is-active")}
      href={link.href}
    >
      {link.label}
    </A>
  );
}

function SectionSidebar({ section, path }: { section: NavSection; path: string }) {
  return (
    <aside className="doc-sidebar" aria-label={section.label + " navigation"}>
      {section.groups.map((group, index) => (
        <div className="sidebar-group" key={group.title ?? index}>
          {group.title ? <p className="sidebar-group__title">{group.title}</p> : null}
          <ul>
            {group.links.map(link => (
              <li key={link.href}>
                <SidebarLink link={link} path={path} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  );
}

function crumbLabel(section: NavSection, path: string): string {
  const link = flattenSection(section).find(item => item.href === path);
  return link?.label ?? section.label;
}

function Crumbs({ section, path }: { section: NavSection; path: string }) {
  const crumbs: { label: string; href?: string }[] = [{ label: "Home", href: "/" }];

  if (section.id === "features") {
    crumbs.push({ label: "Features", href: path === "/features" ? undefined : "/features" });
    if (path !== "/features") {
      crumbs.push({ label: crumbLabel(section, path) });
    }
  } else if (section.id === "migrate") {
    crumbs.push({ label: "Migrate", href: path === "/migrate" ? undefined : "/migrate" });
    if (path !== "/migrate") {
      crumbs.push({ label: crumbLabel(section, path) });
    }
  } else if (section.id === "docs") {
    crumbs.push({ label: "Docs", href: path === "/docs" ? undefined : "/docs" });
    if (path !== "/docs") {
      if (path.startsWith("/docs/api")) {
        crumbs.push({ label: "API reference", href: path === "/docs/api" ? undefined : "/docs/api" });
        if (path !== "/docs/api") {
          crumbs.push({ label: crumbLabel(section, path) });
        }
      } else {
        crumbs.push({ label: crumbLabel(section, path) });
      }
    }
  } else {
    crumbs.push({ label: crumbLabel(section, path) });
  }

  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        {crumbs.map((crumb, index) => (
          <li key={crumb.label + index}>
            {crumb.href ? <A href={crumb.href}>{crumb.label}</A> : <span aria-current="page">{crumb.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function MobileSectionNav({ section, path }: { section: NavSection; path: string }) {
  return (
    <details className="mobile-doc-nav">
      <summary>
        <span>{section.label}</span>
        <Icon name="menu" size={18} />
      </summary>
      <div className="mobile-doc-nav__body">
        {section.groups.map((group, index) => (
          <div key={group.title ?? index}>
            {group.title ? <p className="sidebar-group__title">{group.title}</p> : null}
            <ul>
              {group.links.map(link => (
                <li key={link.href}>
                  <SidebarLink link={link} path={path} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

function PageToc({ items }: { items: TocItem[] }) {
  return (
    <aside className="page-toc" aria-label="On this page">
      <p className="page-toc__title">On this page</p>
      <ul>
        {items.map(item => (
          <li key={item.id}>
            <a href={"#" + item.id}>{item.label}</a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function MobileToc({ items }: { items: TocItem[] }) {
  return (
    <details className="mobile-toc">
      <summary>
        On this page <Icon name="menu" size={15} />
      </summary>
      <ul>
        {items.map(item => (
          <li key={item.id}>
            <a href={"#" + item.id}>{item.label}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Pager({ section, path }: { section: NavSection; path: string }) {
  const links = flattenSection(section);
  const index = links.findIndex(link => link.href === path);

  if (index < 0) {
    return null;
  }

  const previous = index > 0 ? links[index - 1] : undefined;
  const next = index < links.length - 1 ? links[index + 1] : undefined;

  if (!previous && !next) {
    return null;
  }

  return (
    <nav className="pager" aria-label="Previous and next pages">
      {previous ? (
        <A className="pager__link pager__link--prev" href={previous.href}>
          <span className="pager__kicker">
            <Icon name="arrow-left" size={14} /> Previous
          </span>
          <span className="pager__label">{previous.label}</span>
        </A>
      ) : (
        <span />
      )}
      {next ? (
        <A className="pager__link pager__link--next" href={next.href}>
          <span className="pager__kicker">
            Next <Icon name="arrow-right" size={14} />
          </span>
          <span className="pager__label">{next.label}</span>
        </A>
      ) : null}
    </nav>
  );
}

export function DocPage({
  path,
  title,
  lede,
  summary,
  toc,
  children,
  className,
}: {
  path: string;
  title: ReactNode;
  lede?: ReactNode;
  summary?: ReactNode;
  toc?: TocItem[];
  children: ReactNode;
  className?: string;
}) {
  const section = sectionForPath(path);

  return (
    <div className={cx("doc-frame", className)}>
      <div className={cx("doc-layout", toc ? "doc-layout--with-toc" : "doc-layout--no-toc")}>
        {section ? <SectionSidebar section={section} path={path} /> : <div />}
        <div className="doc-main">
          {section ? <MobileSectionNav section={section} path={path} /> : null}
          {section ? <Crumbs section={section} path={path} /> : null}
          <header className="doc-head">
            <h1>{title}</h1>
            {lede ? <p className="lede">{lede}</p> : null}
          </header>
          {summary ? (
            <div className="page-summary">
              <p className="page-summary__label">In short</p>
              <div className="page-summary__body">{summary}</div>
            </div>
          ) : null}
          {toc ? <MobileToc items={toc} /> : null}
          <article className="prose">{children}</article>
          {section ? <Pager section={section} path={path} /> : null}
        </div>
        {toc ? <PageToc items={toc} /> : <div />}
      </div>
    </div>
  );
}

export function PageTitle({
  eyebrow,
  title,
  lede,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
}) {
  return (
    <header className="doc-head">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1>{title}</h1>
      {lede ? <p className="lede">{lede}</p> : null}
    </header>
  );
}
