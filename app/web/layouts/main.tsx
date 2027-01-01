import type { ReactNode } from "react";

import { SiteFooter, SiteHeader } from "../components/site-chrome.js";

export type MainProps = {
  dev: boolean;
  importMap: string;
  router: string;
  routes: string;
  islands: string;
  stylesheets: string[];
  title: string;
  description: string;
  path: string;
  children: ReactNode;
};

export function Main({
  dev,
  importMap,
  router,
  routes,
  islands,
  stylesheets,
  title,
  description,
  path,
  children,
}: MainProps) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#f4f4f2" />
        <link rel="alternate" type="text/markdown" href="/llms.txt" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="r4" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script
          type="importmap"
          dangerouslySetInnerHTML={{ __html: importMap }}
        />
        {stylesheets.map(href => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        {/* Load after the stylesheets so CSS discovery is not blocked; still before
            first paint and before the router, and a parser-blocking classic script
            sets data-theme before the body is parsed. */}
        <script src="/theme.js" />
        {/*
          Rust passes the router URL, route manifest URL, and island registry URL.
          Only named islands present in the DOM are imported. Production paths are
          content-versioned and immutable. This site keeps preload off by default.
        */}
        <script
          type="module"
          src={router}
          data-r4-router=""
          data-islands={islands}
          data-routes={routes}
          data-preload="none"
        />
        {dev ? <script src="/__r4/dev.js" /> : null}
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div data-r4-root="" data-description={description}>
          <SiteHeader path={path} />
          <main className="site-main" id="main">
            {children}
          </main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
