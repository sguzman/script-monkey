# Auto-Continue replacement — design outline

Status: proposed specification, not implemented. Supersedes the retired v0.2.15 workflow; the archive remains untouched.

## Objective

Maximize useful, verified project work per unit of included usage, keeping consumption under the user's control. Do not optimize for maximum reasoning strength or number of turns.

## Model policy

| Model | Role | Default effort |
| --- | --- | --- |
| GPT-6 Luna | Baseline for all automated project iteration | Medium |
| GPT-6.1 Terra | First explicitly approved escalation, for one iteration | Medium |
| GPT-6.2 Sol | Explicitly authorized one-time specialist task | Medium unless the user explicitly approves High |

Only these three models are in scope. Standard speed only. Do not use automatic model choice, automatic adaptive escalation, Fast, or Ultrafast. Model, reasoning effort and speed are independent selections. Medium and High are the supported reasoning levels; Keep is a no-change instruction. High is an exception, not a default.

## Escalation policy

- No automatic increase in model tier or reasoning effort based on an assistant marker, task category, complexity, or a single failed attempt.
- An escalation recommendation must identify a demonstrated technical limitation, what was attempted, why the current configuration cannot reasonably proceed, and the precise bounded next task.
- The user explicitly approves the exact model and effort for one iteration. If rejected or not answered, do not escalate. Do not repeatedly ask for the same escalation.
- Prefer the lowest adequate configuration. Terra is the first model escalation; Sol is reserved for one-time work, not an automatic fallback.
- After the authorized iteration, restore the original configuration automatically, including effort and Standard speed; do not carry escalation into the following iteration. If reversion cannot be verified, pause before preparing another continuation draft.
- Model and reasoning recommendations are separate; recommendations alone must never authorize increasing consumption. Retain the existing reasoning tokens as recommendations (MEDIUM/HIGH/KEEP), subject to this policy. Any new machine-readable approval syntax is a design decision still to be settled.

## Continuation behavior

- Keep the existing approved-scope and terminal-status protocol, milestone marker and bounded waiting durations. 'continue' authorizes the next unfinished portion only.
- Preserve the old manual-send boundary: prepare an unsent literal continuation draft only after the relevant response, status, waiting interval and selected configuration are verified. Submit only by the user's own action. This is not a request to add automatic submission.
- Keep persistent arming, HUD, manual Stop/Kill, per-conversation duplicate protection, stale-response checks and pauses for terminal states or uncertain evidence.
- Respect preexisting drafts, attachments and busy composers. No automatic retries, speculative extra iterations, or new work beyond acceptance criteria.
- Adapt to the unified model picker. Detect the active mode/available controls and verify the exact native model, effort and speed independently. Do not assume fixed slider indices or choose substitutes if an option is absent. If selection is ambiguous, unavailable or verification fails, pause with the reason.
- Preserve the legacy script and prompt in the archive; develop the replacement independently and keep the old endpoint inert until release is explicitly approved.

## Usage and QA

- Standard speed is the sole permitted automatic configuration. Do not invent token multipliers for reasoning levels or equate published Codex estimates with guaranteed Chat capacity.
- If measurement is feasible, prioritize meaningful completed work per observed usage percentage and distinguish five-hour and weekly usage; do not add polling or telemetry that wastes usage. No fabricated exact per-turn cost.
- Limit QA to targeted synthetic regressions and batched live verification of the new picker and explicit one-turn escalation/reversion. Reuse already validated behavior where practical; do not resurrect unrelated projects or prolong the campaign through repeated speculative QA.
- The replacement remains a design until explicitly implemented.

## Unsettled details

The exact UI selectors and available labels for each supported model, the new request/approval marker format, and how one-time selections are authorized in the UI must be determined from live evidence and user approval. Sol High is not a default or implicit entitlement.
