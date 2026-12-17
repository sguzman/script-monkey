# ChatGPT Auto-Continue Usage Guard — v0.1.9

Active replacement for the retired Auto-Continue v0.2.15. The old archive and inert legacy update URL remain untouched.

[Install/update userscript](https://raw.githubusercontent.com/sguzman/script-monkey/main/userscripts/chatgpt.com/chatgpt-auto-continue-v2/chatgpt-auto-continue-usage-guard.user.js) in Tampermonkey. Reload ChatGPT and arm the conversation if it is not already armed. The Chat Signals dependency and existing storage keys remain unchanged. Use [PROMPT.md](PROMPT.md) to replace the automation portion of your custom instructions; keep unrelated preferences and status rules.

## Automatic next-turn configuration

Every fresh, completed assistant response with a valid project status can include one optional standalone CONFIG immediately before the status (or optional MILESTONE). These are the exact supported markers:

```text
[[CONFIG: GPT-6 Luna / Medium]]
[[CONFIG: GPT-6 Luna / High]]
[[CONFIG: GPT-6.1 Terra / Medium]]
[[CONFIG: GPT-6.1 Terra / High]]
[[CONFIG: GPT-6.2 Sol / Medium]]
[[CONFIG: GPT-6.2 Sol / High]]
```

- The user has authorized all six pairs for automatic **one-turn** selection. The HUD no longer has an override dropdown, an approval button, or confirmation dialogs. No INPUT_REQUIRED is needed solely for configuration selection.
- Missing, unsupported, malformed, duplicate, non-footer, or conflicting CONFIG values resolve to GPT-6 Luna / Medium. Quoted, code-formatted, or otherwise excluded markers cannot select a model. Old REASONING footers are accepted for transition compatibility but cannot choose a nonbaseline configuration.
- Model and reasoning are selected and verified as soon as a fresh valid footer settles, including before the countdown or a manual follow-up on a pause status. A request applies to the next user turn only. After that turn, restore Luna Medium, then apply any new valid request from the fresh response. A blank, malformed or missing project footer never reuses a previous request: after a reliably detected fresh completion, enforce Luna Medium even for ordinary chat without a project status, while preparing no continuation. If the footer changes or disappears during a pending countdown, cancel the old request and restore the baseline.
- The status controls the existing continuation/wait timer and pause/notification logic. CONTINUE and WAITING can prepare an **unsent** continuation draft after selection and final readback. Other statuses prepare no draft. User submission is unchanged. Existing drafts/attachments are preserved. Model selection no longer requires an empty composer: existing text or completed attachments do not prevent selection, while a temporarily unavailable or busy composer waits for recovery.
- A restoration obligation is recorded before any nonbaseline selector action and survives reload or navigation. Old requests do not survive reload. Stop/Kill suspends automation; re-arm the original conversation to restore if necessary. Set baseline cancels a pending request and provides recovery after genuine selector failures.
- Speed is entirely user-controlled. The script does not select or verify speed, open the speed submenu, or use speed as a condition of continuation. The platform itself may change defaults on a model change; set Normal manually. No unsupported model or effort is selected.
- The native picker must be uniquely owned and the exact model radio and effort read back. No speculative slider index, default model radio, unrelated click, retry loop or substitution. A refused dismissal waits for manual Esc, with no draft until closed readback. Genuine selector failures pause separately from marker failures. Set baseline can retry immediately; a new reliably completed manual turn gets one new recovery attempt, without repeatedly retrying the same failed turn.

## Verification

Version 0.1.6 passed live Firefox selection of all six permitted configurations across the v0.1.3–0.1.6 sequence. The user confirmed automatic restoration to Luna Medium after every override turn. The picker adapter retains the live-proven model/effort selection and focus-safe closure. Version 0.1.7 removes the manual approval step and uses the complete CONFIG footer as the automatic trigger.

Version 0.1.9 passed JavaScript syntax verification and 232 dependency-free regressions:
- 42 status-marker, 13 legacy reasoning-footer and 21 exact configuration-footer checks;
- 7 unsent-draft safety checks;
- 29 selector regressions and 72 model/effort transition checks;
- 36 integrated armed-state and 12 restoration-policy checks.

Run `node --check chatgpt-auto-continue-usage-guard.user.js`, `node marker.test.cjs`, `node selector.test.cjs`, `node armed-state.test.cjs`, and `node policy.test.cjs`.

The automatic marker-driven path and the v0.1.8 composer-readiness fix, and the v0.1.9 missing-footer baseline and fresh-turn recovery fixes are verified synthetically, not yet in the user's live browser. The previously verified native picker paths are retained. Observe the next ordinary project iteration; no extra costly model calls or repeated selector-only QA are requested.

Historical diagnostics and earlier implementation notes remain in Git history; see also [the archived replacement design](../chatgpt-auto-continue/REPLACEMENT-DESIGN.md) for historical context. The current prompt and this README supersede the earlier approval policy.
