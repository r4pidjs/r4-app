# Agent instructions

## Change quality gate (hard no-nos)

These rules apply to every change, including runtime or dependency upgrades, app code, build configuration, assets, and tests.

A change must not cause any of the following:

- **Behavior regression** — a broken test, contract, output, accessibility, or user-visible behavior.
- **Performance regression** — lower throughput, higher latency, or any adverse performance implication.
- **Bundle size increase** — growth in client JS/CSS, static assets, the server bundle, or the release binary.
- **CPU usage increase** — more CPU work per request, per operation, or at idle.
- **Memory usage increase** — higher peak RSS, retained memory, or allocation.

If any of these happens, or could reasonably be happening:

1. **Stop and flag it explicitly to the user.** Call it a blocking no-go; do not describe the change as ready or mergeable.
2. Include the before → after numbers (from the same environment), the affected scenario or path, and the likely cause.
3. Do not proceed unless the user explicitly accepts it. A gain in another metric or a better aggregate score does not cancel a regression.

Compare every scenario and metric individually, never just an aggregate. Small or apparently noisy increases still count until a paired, same-conditions measurement shows otherwise. If an impact cannot be measured, say so and flag the risk before proceeding.

## Workspace hygiene

- Never let Cargo build artifacts land in `app/`. r4's asset server walks the app root to build the import map, so `app/target` files get embedded in every HTML response (and blow up its size). The root `.cargo/config.toml` and `app/.cargo/config.toml` both point `target-dir` at the repository-level `target/`; keep it that way. If `app/target` appears, remove it and fix the command that created it.
