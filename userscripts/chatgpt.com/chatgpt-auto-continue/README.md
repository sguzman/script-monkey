# ChatGPT Auto-Continue

Auto-Continue v0.3.4 watches an ongoing ChatGPT project, displays the next step in a floating panel and can prepare an unsent `continue` draft. You review and send each message. The script can switch between Medium and High in regular GPT-6.2 Chat. It never selects a model.

[Install v0.3.4](https://raw.githubusercontent.com/sguzman/script-monkey/auto-continue/regular-chat-6-2/userscripts/chatgpt.com/chatgpt-auto-continue/chatgpt-auto-continue.user.js) · [Copy the custom instructions](custom-instructions.md) · [Chat Signals](https://github.com/sguzman/chat-signals)

Version 0.3.4 restores the behavior of v0.2.15. The higher version number lets users of v0.3.3 update in place. If you changed your custom instructions for v0.3.3, replace only [Adaptive reasoning strength](reasoning-6.2.md) with the original section.

## Setup

1. Enable [Chat Signals](https://github.com/sguzman/chat-signals) and install the userscript with Tampermonkey. Reload any open ChatGPT tabs. No build is needed.
2. For a new setup, open [the complete instructions](custom-instructions.md), choose **Copy raw file** and paste the five sections into your custom instructions. Keep unrelated preferences. If the first four sections are already in place, replace only [Adaptive reasoning strength for GPT-6.2 regular Chat](reasoning-6.2.md).
3. For automatic reasoning changes, select **GPT-6.2** in regular Chat and start at Medium or High. For reminders and drafts alone, turn off **Apply reasoning recommendation** in the gear menu.
4. Open an approved project and click **Start dry run**. Send a new message or start monitoring while a reply is being generated. After a reload, send a fresh message to resume monitoring.
5. At **Ready**, check the selected effort and review the draft. Send it when you want to proceed. The panel then watches the next reply.

## Panel controls

- Click **Stop** to explicitly disarm. Otherwise the armed intent remains active for this conversation in the current tab, including across reloads where session storage is available. Reloads never replay an old marker: manually send the next message to establish fresh evidence. Navigating away suspends monitoring and releases the lock; returning reacquires it. To arm a different conversation in the same tab, Stop the old one first.
- Drag the **Dry Run** title to move the HUD. Click **−** to collapse it and **+** to restore it; monitoring continues while minimized. Position and minimized state are retained for the browser tab across reloads where session storage is available.
- Click **×** to kill the script for the current page: stop monitoring, release the conversation lock, cancel the timer, disconnect observers, deactivate the keyboard guard, remove the HUD, and close its audio context. Use **Tampermonkey → Restore Auto-Continue HUD** to reopen and expand the panel without reloading. It reopens idle after an explicit Kill; click Start dry run to begin monitoring. Ordinary reloads preserve armed intent. An already prepared draft is not deleted.

The gear sets the maximum observed manual follow-ups (default 30), short delay (default 3 seconds), default waiting interval (default 3 minutes), the **Prepare unsent continue draft** and **Apply reasoning recommendation** checkboxes (both enabled by default), and desktop/sound preferences for each event, including **Manual action ready**. Settings apply to the next run. The default continuation prompt is `continue` again; the previous stock long prompt migrates automatically, while other custom prompts are retained. **Reset prompt** restores `continue`. The old automatic-send setting is now a manual-follow-up budget. There is no automatic mode.

## How the protocol works

The [shared instructions](shared-instructions.md) cover execution, status markers, waiting and formatting. Append the [reasoning section for GPT-6.2 regular Chat](reasoning-6.2.md) after a blank line. The [complete file](custom-instructions.md) already combines both parts. Use either the complete file or the parts to avoid duplicating instructions.

The [custom instructions](custom-instructions.md) tell ChatGPT how to handle ongoing projects and format the end of each reply. The script reads that footer. Ordinary conversations do not need markers.

| Section | Purpose |
| --- | --- |
| [Long-lived project execution](shared-instructions.md#long-lived-project-execution) | Keeps each continuation within the approved scope and preserves progress for handoff. |
| [Automation protocol](shared-instructions.md#automation-protocol) | Distinguishes more work, a wait, a request for help and completion. |
| [Adaptive waiting](shared-instructions.md#adaptive-waiting) | Sets the next suggested check between one second and 24 hours. |
| [Marker formatting](shared-instructions.md#marker-formatting) | Places the reasoning recommendation first, an optional milestone second and the status last. |
| [Adaptive reasoning strength](reasoning-6.2.md) | Recommends Medium, High or keeping the current level. |

For example, a reply that reports a milestone and recommends routine follow-up ends with these three separate paragraphs.

~~~text
[[REASONING: MEDIUM]]

[[MILESTONE]]

[[CONTINUE]]
~~~

| Final status | What the panel does |
| --- | --- |
| `[[CONTINUE]]` | Starts the short countdown before the next manual follow-up. |
| `[[WAITING: 5m]]` or `[[WAITING]]` | Uses the requested interval or the configured default. The timer reminds you when to check again. |
| `[[QA_REQUIRED]]`, `[[INPUT_REQUIRED]]`, `[[BLOCKED]]`, `[[CONTEXT_LIMIT]]` or `[[ALL_DONE]]` | Pauses without changing effort or preparing a draft. Monitoring stays armed for your next manual turn. |

**Reasoning levels.** Use `MEDIUM` for routine work, `HIGH` for difficult steps and `KEEP` to leave the current level alone. Unsupported recommendations prevent draft preparation.

## Countdown and safety

- Explicit valid WAITING durations take precedence over the default, and the countdown displays the source (`agent` or `default`). CONTINUE also displays a countdown.
- At expiry the same conversation, fresh reply and exact marker must still match. The HUD announces Ready once, then waits for the next manual turn without a ready-state deadline.
- With draft preparation enabled, the script attempts one literal `continue` insertion after a verified countdown expiry. It skips existing text, non-text content, attachments, ambiguous composers and other focused controls. If insertion is unavailable or unconfirmed, review the composer and type manually. Disable the checkbox for read-only reminders. There are no simulated send clicks, composer keystrokes, submissions, automatic retries, API requests or automatic navigation. When automatic reasoning is enabled, only the uniquely identified native reasoning control and exact option may receive clicks. Missing, ambiguous, unsupported, or unverified selection stops draft preparation and displays the requested level for manual review. No tag or KEEP leaves the current effort unchanged. The script does not switch models and never selects any reasoning level other than Medium or High. Unsupported tags fail closed.
- Only explicit Stop or Kill clears armed intent. Terminal markers (including QA, input, completion, blocked and context handoff) pause without preparing a draft. A new manually submitted user turn resumes monitoring. Network errors, missing or uncertain Signals, missing markers and incomplete evidence suspend action until reliable evidence returns. A changed status or reasoning tag at expiry pauses rather than preparing a stale draft. Sending a fresh manual turn early abandons the old countdown. The follow-up budget pauses monitoring until the next manual turn, which starts a fresh budget. There is no automatic timeout disarm. Paused alerts are deduplicated, and unavailable locks are retried while armed.
- A per-conversation Web Lock prevents duplicate monitoring. Existing Signals metadata is not browser-attested. Browser suspension may delay reminders.
- The script still inspects local rendered status markers; this is not a guarantee of compliance with the [consumer terms](https://openai.com/policies/terms-of-use/) or an exemption from platform limits.

## QA

The marker parser recognizes standalone terminal status blocks even when a rendered file card follows them. Ordinary trailing prose, unrelated links and duplicate status blocks still fail closed. Run `node marker.test.cjs` in this directory for dependency-free synthetic regression fixtures. Version 0.2.6 also checks ellipsized filenames and rendered open shadow roots. If recognition fails, the HUD includes trailing text-run counts and element kinds without exposing document filenames or response text. Version 0.2.7 recognizes iconless two-span filename/type cards. If a live card is still rejected, use Tampermonkey → Inspect latest response marker to copy a local structural report (no raw response text or filenames). Version 0.2.8 uses the observed nested filename/type span ancestry and already-visible text runs to recognize trailing file cards. The reconstructed live structure is covered by 42 passing synthetic regression tests. Live Firefox/Tampermonkey QA passed twice on 2026-12-01 with the trailing PDF attachment fixture; the second run was confirmed by a screenshot showing v0.2.8 in Ready state with an unsent draft prepared. No automatic submission was performed. Other attachment formats have not been independently live-tested.

- Start during a fresh response with CONTINUE: countdown, one Ready reminder, unsent `continue` draft in an eligible empty composer, no submission. Repeat with draft preparation disabled and verify unchanged composer.
- Manually send a new message after Ready: HUD watches the new reply; repeat for WAITING, then a terminal marker.
- Verify 10s, 2h, bare WAITING, invalid durations, Stop, navigation, existing draft and reload behavior. For 0.2.9 specifically verify terminal-marker pause and fresh-turn resume, network recovery, and reload with no historical draft. Run node armed-state.test.cjs for 20 mocked state-machine regressions; live Firefox/Tampermonkey verification of the new armed behavior is still pending.
- Confirm a Ready state remains idle without manual input and that the prior automatic script is no longer loaded.
- Drag, collapse and restore the HUD; verify the title remains reachable and the position survives reload. Kill during monitoring or countdown, verify no subsequent draft/reminder appears, and use the Tampermonkey menu to restore an idle HUD. Repeat the command to verify no duplicate panel or monitoring loop appears.

Authoring checks: JavaScript syntax compilation, explicit and default wait durations, countdown formatting, invalid marker rejection, static absence of submission/network operations and Ready state transition passed. v0.2.0 countdown and Ready notification were confirmed by the user in a live chat. v0.2.1 syntax and eight mocked draft-preparation checks passed. Live draft preparation was subsequently confirmed in v0.2.8 during the attachment regression tests.

### v0.2.12 reasoning QA

Synthetic footer, selector, and state-machine regressions cover valid and invalid tags, duplicate tags, missing/ambiguous controls, unavailable options, unchanged effort, verification failure and stale recommendations. The native ChatGPT selector and its labels have not yet been verified in a live browser. Test High → Medium and Medium → High in an armed chat, confirm the displayed native selection and unsent draft, then test KEEP and a terminal status. If the HUD reports a missing selector, inspect the live native reasoning control before expanding the adapter. No automatic prompt submission is introduced.

### Observed composer trigger (v0.2.12)

The user supplied live Firefox markup showing a composer button with `data-composer-navigation-target="reasoning"`, `data-selected-reasoning-effort="medium"`, `aria-haspopup="menu"`, and `aria-label="Select ChatGPT model"`. The adapter now identifies this button without relying on obfuscated CSS classes and verifies the selected effort using its explicit data attribute. The observed Radix-style trigger is opened with a targeted pointerdown. The open-menu option HTML was not supplied; option discovery still requires exact identifiable Medium/High menu items. Live switching remains to be tested. Prompt submission remains manual.

### v0.2.13: built-in reasoning diagnostic

After a failed reasoning transition, use Tampermonkey → Copy reasoning diagnostic. The script captures a bounded structural snapshot while the popup is open; no developer tools or timed copying are required. The snapshot contains selected control attributes and allowlisted labels, not conversation text or full HTML. This release is diagnostic-only: the slider interaction still requires evidence and live testing.

### v0.2.14: reasoning slider adapter

The live v0.2.13 diagnostic confirms the opened native menu contains one horizontal ARIA slider with min 0, max 2, and current value 1 for Medium. The adapter recognizes that structure and uses one targeted ArrowRight (Medium to High) or ArrowLeft (High to Medium), verifying the trigger's explicit selected effort and popup closure before preparing a draft. High at index 2 is an inference, not a live-verified mapping; a mismatching scale, unavailable focus, ambiguous slider, failed verification, or unclosed popup prevents draft preparation. KEEP does not interact with the selector. No prompt is submitted. Live Firefox QA is pending.

### v0.2.15: verified reasoning focus handoff

Live user screenshots confirmed High → Medium with draft preparation, and Medium → High with successful verification but a focused control blocking draft preparation. A successful actual reasoning transition now allows draft preparation to reclaim focus from the exact verified reasoning trigger, without allowing unrelated controls to be overridden. Existing drafts, attachments, busy composers, and failed focus checks remain protected. This is a targeted fix. Live draft handoff in both directions was subsequently confirmed on v0.2.15 (see below). The script still never submits prompts.


### v0.2.15 reasoning feature acceptance — 2026-12-09

Firefox/Tampermonkey, v0.2.15, live user QA:

| Test | Result | Evidence |
| --- | --- | --- |
| High → Medium | PASS | User screenshots show Medium verified in HUD and populated continuation composer. |
| Medium → High | PASS | User screenshots show High verified in HUD and populated continuation composer. |
| KEEP | PASS | User confirmed the KEEP test succeeded and submitted the next turn. |

The approved reasoning-selection feature is complete: Medium, High and Keep only, with automatic effort switching and unsent continuation draft preparation. No automatic submission was added. 110 synthetic regressions passed during v0.2.15 implementation. Other historical QA items outside this feature retain their existing status; no additional live terminal-status test is claimed here. No script update is required for this documentation-only closeout.
