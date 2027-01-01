export type NavLink = {
  href: string;
  label: string;
};

export type NavGroup = {
  title?: string;
  links: NavLink[];
};

export type NavSection = {
  id: "features" | "docs" | "migrate" | "learn";
  label: string;
  groups: NavGroup[];
};

export const NAV = {
  features: {
    id: "features",
    label: "Features",
    groups: [
      {
        links: [
          { href: "/features", label: "Features overview" },
          { href: "/features/ssr", label: "React SSR in Rust" },
          { href: "/features/islands", label: "Islands & HTML navigation" },
          { href: "/features/caching", label: "ISR & HTTP caching" },
          { href: "/features/rpc", label: "Typed RPC & sessions" },
          { href: "/features/assets", label: "Assets & build" },
          { href: "/features/delivery", label: "HTTP delivery & ops" },
        ],
      },
    ],
  },
  docs: {
    id: "docs",
    label: "Docs",
    groups: [
      {
        title: "Start here",
        links: [
          { href: "/docs", label: "Docs overview" },
          { href: "/docs/getting-started", label: "Get started" },
          { href: "/docs/routing", label: "Routing & pages" },
          { href: "/docs/cli", label: "CLI & environment" },
        ],
      },
      {
        title: "API reference",
        links: [
          { href: "/docs/api", label: "API overview" },
          { href: "/docs/api/app", label: "App, pages & cache" },
          { href: "/docs/api/rpc", label: "Typed RPC & access" },
          { href: "/docs/api/renderer", label: "Renderer & HTTP" },
          { href: "/docs/api/assets", label: "Assets & transforms" },
        ],
      },
    ],
  },
  migrate: {
    id: "migrate",
    label: "Migrate",
    groups: [
      {
        links: [
          { href: "/migrate", label: "Migration guide" },
          { href: "/migrate/nextjs", label: "From Next.js" },
          { href: "/migrate/react-router", label: "From React Router 8" },
          { href: "/migrate/tanstack-start", label: "From TanStack Start" },
          { href: "/migrate/vite-react", label: "From Vite + React" },
        ],
      },
    ],
  },
  learn: {
    id: "learn",
    label: "Learn",
    groups: [
      {
        links: [
          { href: "/why", label: "Why r4" },
          { href: "/philosophy", label: "Philosophy" },
          { href: "/architecture", label: "Architecture" },
          { href: "/benchmarks", label: "Benchmarks" },
          { href: "/compare", label: "Compare" },
          { href: "/faq", label: "FAQ & limits" },
          { href: "/roadmap", label: "Roadmap & status" },
          { href: "/about", label: "About this site" },
        ],
      },
    ],
  },
} as const satisfies Record<string, NavSection>;

export const PRIMARY_NAV: { href: string; label: string; also?: string[] }[] = [
  { href: "/features", label: "Features" },
  { href: "/docs", label: "Docs" },
  { href: "/migrate", label: "Migrate" },
  { href: "/benchmarks", label: "Benchmarks" },
  { href: "/compare", label: "Compare" },
  {
    href: "/why",
    label: "Why r4",
    also: ["/philosophy", "/architecture", "/faq", "/roadmap", "/about"],
  },
];

const LEARN_PATHS = new Set([
  "/why",
  "/philosophy",
  "/architecture",
  "/benchmarks",
  "/compare",
  "/faq",
  "/roadmap",
  "/about",
]);

export function sectionForPath(path: string): NavSection | null {
  if (path === "/features" || path.startsWith("/features/")) {
    return NAV.features;
  }

  if (path === "/docs" || path.startsWith("/docs/")) {
    return NAV.docs;
  }

  if (path === "/migrate" || path.startsWith("/migrate/")) {
    return NAV.migrate;
  }

  if (LEARN_PATHS.has(path)) {
    return NAV.learn;
  }

  return null;
}

export function flattenSection(section: NavSection): NavLink[] {
  return section.groups.flatMap(group => group.links);
}

export function isNavActive(path: string, href: string): boolean {
  return path === href || path.startsWith(href + "/");
}

export function isPrimaryActive(path: string, item: (typeof PRIMARY_NAV)[number]): boolean {
  if (isNavActive(path, item.href)) {
    return true;
  }

  if (item.also?.includes(path)) {
    return true;
  }

  return false;
}

export const ALL_NAV_PATHS: string[] = [
  ...Object.values(NAV).flatMap(section => flattenSection(section).map(link => link.href)),
];
