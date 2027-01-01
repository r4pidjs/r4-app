export const GUIDE_ORIGIN = "https://r4js.motss.workers.dev";

/** Build a page-specific prompt that points a coding agent at the guide and the full reference. */
export function guidePrompt(path: string, task: string): string {
  return (
    "Read " + GUIDE_ORIGIN + path + ".md and " + GUIDE_ORIGIN + "/llms-full.txt first. " +
    task +
    " Do not invent APIs or upgrade dependencies. Stop at the first blocking error and report it."
  );
}

export function AgentPrompt({ prompt }: { prompt: string }) {
  return (
    <div className="agent-prompt" data-agent-prompt="">
      <div className="agent-prompt__bar">
        <span className="agent-prompt__label">AI prompt</span>
        <button
          aria-live="polite"
          className="agent-prompt__copy"
          data-copy-prompt=""
          type="button"
        >
          Copy prompt
        </button>
      </div>
      <pre className="agent-prompt__text" tabIndex={0}>
        <code>{prompt}</code>
      </pre>
    </div>
  );
}
