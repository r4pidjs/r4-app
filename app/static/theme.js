(() => {
  "use strict";

  const root = document.documentElement;
  const key = "r4-theme";
  const query = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const meta = document.querySelector('meta[name="theme-color"]');
  let saved = null;

  try {
    saved = localStorage.getItem(key);
  } catch {
    // Storage can be unavailable in privacy modes. Fall back to the system setting.
  }

  if (saved !== "light" && saved !== "dark") {
    saved = null;
  }

  const initial = saved || (query && query.matches ? "dark" : "light");
  root.dataset.theme = initial;
  root.classList.add("js");

  function paint(theme) {
    root.dataset.theme = theme;

    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#0a0b0d" : "#f4f4f2");
    }
  }

  paint(initial);

  window.addEventListener("r4:page", () => {
    const description = document.querySelector("[data-r4-root]")?.getAttribute("data-description");

    if (!description) {
      return;
    }

    for (const [selector, content] of [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', document.title],
      ['meta[property="og:description"]', description],
      ['meta[name="twitter:title"]', document.title],
      ['meta[name="twitter:description"]', description],
    ]) {
      document.querySelector(selector)?.setAttribute("content", content);
    }
  });

  function commit(theme) {
    paint(theme);

    try {
      localStorage.setItem(key, theme);
    } catch {
      // The selected theme still applies for this document.
    }
  }

  function apply(theme, animate) {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (animate && !reduce && typeof document.startViewTransition === "function") {
      try {
        document.startViewTransition(() => commit(theme));
        return;
      } catch {
        // Fall through to a normal theme change if the API is unavailable.
      }
    }

    commit(theme);
  }

  const copyResets = new WeakMap();

  document.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : null;

    if (!target) {
      return;
    }

    if (target.closest("[data-theme-toggle]")) {
      apply(root.dataset.theme === "dark" ? "light" : "dark", true);
      return;
    }

    const copyButton = target.closest("[data-copy-prompt]");

    if (!copyButton) {
      return;
    }

    const code = copyButton.closest("[data-agent-prompt]")?.querySelector(".agent-prompt__text code");
    const text = code ? code.textContent || "" : "";
    const finish = message => {
      window.clearTimeout(copyResets.get(copyButton));
      copyButton.textContent = message;
      copyResets.set(copyButton, window.setTimeout(() => {
        copyButton.textContent = "Copy prompt";
        copyResets.delete(copyButton);
      }, 1600));
    };

    if (!text || !navigator.clipboard || !navigator.clipboard.writeText) {
      finish("Copy unavailable");
      return;
    }

    try {
      navigator.clipboard.writeText(text).then(() => finish("Copied"), () => finish("Copy failed"));
    } catch {
      finish("Copy failed");
    }
  });

  if (query) {
    const followSystem = event => {
      let preference = null;

      try {
        preference = localStorage.getItem(key);
      } catch {
        // Treat storage failure as "no explicit preference".
      }

      if (preference === "light" || preference === "dark") {
        return;
      }

      apply(event.matches ? "dark" : "light", false);
    };

    if (query.addEventListener) {
      query.addEventListener("change", followSystem);
    } else if (query.addListener) {
      query.addListener(followSystem);
    }
  }
})();
