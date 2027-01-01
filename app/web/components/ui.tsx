import type { AnchorHTMLAttributes, ReactNode } from "react";

import { Icon, type IconName } from "./icons.js";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

type AnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  children: ReactNode;
};

/** An internal anchor opts into the r4 HTML client router; external links do not. */
export function A({ href, className, children, ...rest }: AnchorProps) {
  const internal = href.startsWith("/") && !href.startsWith("//");

  return (
    <a
      href={href}
      className={className}
      {...(internal ? { "data-r4-link": "" } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}

export function Ext({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a className={cx("ext-link", className)} href={href} rel="noreferrer" target="_blank">
      {children}
      <Icon name="external" size={14} />
    </a>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  icon = "arrow-right",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  icon?: IconName | null;
  className?: string;
}) {
  return (
    <A className={cx("btn", "btn--" + variant, className)} href={href}>
      <span>{children}</span>
      {icon ? <Icon name={icon} size={17} /> : null}
    </A>
  );
}

export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <A className={cx("arrow-link", className)} href={href}>
      <span>{children}</span>
      <Icon name="arrow-right" size={16} />
    </A>
  );
}

const CALLOUTS: Record<string, { icon: IconName; label: string }> = {
  note: { icon: "info", label: "Note" },
  tip: { icon: "lightbulb", label: "Tip" },
  warn: { icon: "warning", label: "Heads up" },
};

export function Callout({
  kind = "note",
  title,
  children,
}: {
  kind?: "note" | "tip" | "warn";
  title?: string;
  children: ReactNode;
}) {
  const config = CALLOUTS[kind];

  return (
    <aside className={cx("callout", "callout--" + kind)} aria-label={title ?? config.label}>
      <span className="callout__icon" aria-hidden="true">
        <Icon name={config.icon} size={18} />
      </span>
      <div className="callout__body">
        <p className="callout__title">{title ?? config.label}</p>
        <div className="callout__content">{children}</div>
      </div>
    </aside>
  );
}

const RUST_WORDS = new Set([
  "as", "async", "await", "break", "const", "continue", "crate", "else", "enum", "false",
  "fn", "for", "if", "impl", "in", "let", "loop", "match", "mod", "move", "mut", "pub",
  "ref", "return", "self", "Self", "static", "struct", "super", "trait", "true", "type",
  "unsafe", "use", "where", "while", "dyn", "extern",
]);

const TS_WORDS = new Set([
  "as", "async", "await", "break", "case", "catch", "class", "const", "continue", "default",
  "else", "export", "extends", "false", "finally", "for", "from", "function", "if", "import",
  "in", "instanceof", "let", "new", "null", "of", "return", "switch", "this", "throw", "true",
  "try", "type", "typeof", "undefined", "var", "void", "while", "interface", "satisfies",
]);

const BASH_WORDS = new Set(["if", "then", "else", "fi", "for", "in", "do", "done", "while", "export", "set", "local"]);

type TokenKind = "comment" | "string" | "keyword" | "type" | "number" | null;

function stringPattern(): string {
  return ["\"", "'", "`"]
    .map(quote => {
      const escaped = "\\" + quote;
      return escaped + "(?:\\\\[\\s\\S]|[^\\\\" + quote + "])*" + escaped;
    })
    .join("|");
}

function tokenPattern(lang: string): RegExp | null {
  if (lang === "text" || lang === "txt") {
    return null;
  }

  const hashComments = lang === "bash" || lang === "sh" || lang === "toml";
  const comments = (hashComments ? "#[^\\n]*|" : "") + "//[^\\n]*|/\\*[\\s\\S]*?\\*/|<!--[\\s\\S]*?-->";
  const words = lang === "rust" ? RUST_WORDS : lang === "tsx" || lang === "ts" || lang === "js" || lang === "jsx" ? TS_WORDS : lang === "bash" || lang === "sh" ? BASH_WORDS : null;
  const parts = [comments, stringPattern()];

  if (words) {
    parts.push("\\b(?:" + Array.from(words).sort((a, b) => b.length - a.length).join("|") + ")\\b");
  }

  if (lang === "rust" || lang === "tsx" || lang === "ts" || lang === "js" || lang === "jsx") {
    parts.push("\\b[A-Z][A-Za-z0-9_]*\\b");
  }

  parts.push("\\b\\d[\\d_]*(?:\\.\\d+)?\\b");

  return new RegExp(parts.join("|"), "g");
}

function classify(token: string, lang: string): TokenKind {
  if (token.startsWith("//") || token.startsWith("/*") || token.startsWith("<!--") || ((lang === "bash" || lang === "sh" || lang === "toml") && token.startsWith("#"))) {
    return "comment";
  }

  if (token.startsWith("\"") || token.startsWith("'") || token.startsWith("`")) {
    return "string";
  }

  if (/^\d/.test(token)) {
    return "number";
  }

  if ((lang === "rust" && RUST_WORDS.has(token)) || ((lang === "tsx" || lang === "ts" || lang === "js" || lang === "jsx") && TS_WORDS.has(token)) || ((lang === "bash" || lang === "sh") && BASH_WORDS.has(token))) {
    return "keyword";
  }

  if (/^[A-Z]/.test(token)) {
    return "type";
  }

  return null;
}

function highlight(code: string, lang: string): ReactNode[] {
  const pattern = tokenPattern(lang);

  if (pattern === null) {
    return [code];
  }

  const out: ReactNode[] = [];
  let last = 0;
  let index = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(code)) !== null) {
    if (match.index > last) {
      out.push(code.slice(last, match.index));
    }

    const kind = classify(match[0], lang);
    out.push(
      kind === null ? (
        match[0]
      ) : (
        <span className={"tok-" + kind} key={index++}>
          {match[0]}
        </span>
      ),
    );
    last = match.index + match[0].length;

    if (match[0].length === 0) {
      pattern.lastIndex += 1;
    }
  }

  if (last < code.length) {
    out.push(code.slice(last));
  }

  return out;
}

export function CodeBlock({
  code,
  lang = "text",
  title,
  caption,
  compact = false,
}: {
  code: string;
  lang?: "rust" | "tsx" | "ts" | "js" | "jsx" | "bash" | "toml" | "json" | "css" | "html" | "text";
  title?: string;
  caption?: string;
  compact?: boolean;
}) {
  const source = code.replace(/^\n+/, "").replace(/\s+$/, "");
  const label = title ? title + " code sample" : lang.toUpperCase() + " code sample";

  return (
    <figure className={cx("codeblock", compact && "codeblock--compact")}>
      {title || lang !== "text" ? (
        <figcaption className="codeblock__bar">
          <span className="codeblock__title">{title ?? "Example"}</span>
          <span className="codeblock__lang">{lang}</span>
        </figcaption>
      ) : null}
      <pre className="codeblock__pre" tabIndex={0} aria-label={label}>
        <code>{highlight(source, lang)}</code>
      </pre>
      {caption ? <figcaption className="codeblock__caption">{caption}</figcaption> : null}
    </figure>
  );
}

export function CheckList({
  items,
  tone = "check",
}: {
  items: ReactNode[];
  tone?: "check" | "cross";
}) {
  return (
    <ul className={cx("check-list", tone === "cross" && "check-list--cross")}>
      {items.map((item, index) => (
        <li key={index}>
          <span className="check-list__mark" aria-hidden="true">
            <Icon name={tone === "cross" ? "x" : "check"} size={15} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Stat({
  value,
  label,
  tone,
}: {
  value: ReactNode;
  label: ReactNode;
  tone?: "blue" | "cyan" | "lime";
}) {
  return (
    <div className={cx("stat", tone && "stat--" + tone)}>
      <div className="stat__value">{value}</div>
      <div className="stat__label">{label}</div>
    </div>
  );
}
