# ChatGPT Auto-Continue — manual dry run

Version 0.3.3 provides a movable, collapsible, dismissible reminder HUD, optional next-turn reasoning selection, and optional unsent draft preparation. No build or npm required. Chat Signals is still required.

[Install or update the userscript](https://raw.githubusercontent.com/sguzman/script-monkey/main/userscripts/chatgpt.com/chatgpt-auto-continue/chatgpt-auto-continue.user.js)

## Start

1. Update the userscript and reload existing ChatGPT tabs so old code is no longer running.
2. Enable Chat Signals and open an existing conversation.
3. Click **Start dry run** during generation, or arm it and manually send the first message.
4. Review the status and countdown. At **Ready**, the script attempts to prepare the literal `continue` draft in an empty composer. Review it and manually send only if desired. The HUD watches the next fresh response and repeats.
5. Click **Stop** to explicitly disarm. Otherwise the armed intent remains active for this conversation in the current tab, including across reloads where session storage is available. Reloads never replay an old marker: manually send the next message to establish fresh evidence. Navigating away suspends monitoring and releases the lock; returning reacquires it. To arm a different conversation in the same tab, Stop the old one first.
6. Drag the **Dry Run** title to move the HUD. Click **−** to collapse it and **+** to restore it; monitoring continues while minimized. Position and minimized state are retained for the browser tab across reloads where session storage is available.
7. Click **×** to kill the script for the current page: stop monitoring, release the conversation lock, cancel the timer, disconnect observers, deactivate the keyboard guard, remove the HUD, and close its audio context. Use **Tampermonkey → Restore Auto-Continue HUD** to reopen and expand the panel without reloading. It reopens idle after an explicit Kill; click Start dry run to begin monitoring. Ordinary reloads preserve armed intent. An already prepared draft is not deleted.

The gear sets the maximum observed manual follow-ups (default 30), short delay (default 3 seconds), default waiting interval (default 3 minutes), the **Prepare unsent continue draft** and **Apply reasoning recommendation** checkboxes (both enabled by default), and desktop/sound preferences for each event, including **Manual action ready**. Settings apply to the next run. The default continuation prompt is `continue` again; the previous stock long prompt migrates automatically, while other custom prompts are retained. **Reset prompt** restores `continue`. The old automatic-send setting is now a manual-follow-up budget. There is no automatic mode.

## Project protocol (global custom instructions)

Apply only to approved ongoing projects. A message of "continue" authorizes the next unfinished part of the approved plan, not expansion of scope. Execute meaningful work, do not repeat completed steps, and never invent work, artifacts, commits, test results or verification. Maintain accurate accounting, persist artifacts promptly in the designated durable source of truth, verify persistence, and make the project resumable. Batch human QA. Stop when the approved acceptance criteria are met. If already done, report completion without inventing further work.

End each project-related response with exactly one plain, standalone final paragraph:

| Marker | Meaning |
| --- | --- |
| `[[CONTINUE]]` | Actionable unfinished work remains |
| `[[ALL_DONE]]` | Approved scope complete; available verification performed |
| `[[QA_REQUIRED]]` | Human inspection/test needed |
| `[[INPUT_REQUIRED]]` | Human input/decision needed |
| `[[BLOCKED]]` | Cannot proceed |
| `[[WAITING: 30s]]`, `[[WAITING: 5m]]`, `[[WAITING: 2h]]` | External dependency pending; retry with `continue` after the agent-selected polling interval |
| `[[WAITING]]` | External dependency pending; use the configured default waiting interval when no meaningful interval can be estimated |
| `[[CONTEXT_LIMIT]]` | Preserve work and hand off to a new chat |

Replace only your **Adaptive reasoning strength** section with [this ready-to-paste text](adaptive-reasoning.txt). The accepted efforts are `MEDIUM`, `HIGH`, `EXTRA_HIGH`, `MAX` and `KEEP`. Use the underscore in `EXTRA_HIGH`. The budget rule is a recommendation in the instructions. An explicit repeat is honored. KEEP and older replies without a tag leave the current effort alone, even at Max.

Optionally emit a separate plain paragraph `[[MILESTONE]]` immediately before the final status. Put a blank line before each marker so Markdown creates separate paragraphs. Do not quote, bold, or put markers in code. Explain the required human action before the marker. Do not claim you know the exact context budget if unavailable. Marker claims are model assertions, not independent proof of completed work.

Use WAITING only for a real external dependency when polling is appropriate and no human action is required. Prefer `[[WAITING: Ns]]`, `[[WAITING: Nm]]` or `[[WAITING: Nh]]` with a positive integer and a total duration from 1 second through 24 hours. The interval is a suggested time to check the dependency again, not a promise that it will finish by then. Reassess after each retry. Use bare `[[WAITING]]` if no meaningful interval can be estimated. Do not combine markers or use WAITING for unfinished work that can be performed in the current turn.


## Countdown and safety

- Explicit valid WAITING durations take precedence over the default, and the countdown displays the source (`agent` or `default`). CONTINUE also displays a countdown.
- At expiry the same conversation, fresh reply and exact marker must still match. The HUD announces Ready once, then waits for the next manual turn without a ready-state deadline.
- With draft preparation enabled, the script attempts one literal `continue` insertion after a verified countdown expiry. It skips existing text, non-text content, attachments, ambiguous composers and other focused controls. If insertion is unavailable or unconfirmed, review the composer and type manually. Disable the checkbox for read-only reminders. There are no simulated send clicks, composer keystrokes, submissions, automatic retries, API requests or automatic navigation. When automatic reasoning is enabled, only the uniquely identified native reasoning control and exact option may receive clicks. Missing, ambiguous, unsupported, or unverified selection stops draft preparation and displays the requested level for manual review. No tag or KEEP leaves the current effort unchanged. The script does not switch models and targets Medium, High, Extra High or Max only. Unsupported tags fail closed.
- Only explicit Stop or Kill clears armed intent. Terminal markers (including QA, input, completion, blocked and context handoff) pause without preparing a draft. A new manually submitted user turn resumes monitoring. Network errors, missing or uncertain Signals, missing markers and incomplete evidence suspend action until reliable evidence returns. A changed status or reasoning tag at expiry pauses rather than preparing a stale draft. Sending a fresh manual turn early abandons the old countdown. The follow-up budget pauses monitoring until the next manual turn, which starts a fresh budget. There is no automatic timeout disarm. Paused alerts are deduplicated, and unavailable locks are retried while armed.
- A per-conversation Web Lock prevents duplicate monitoring. Existing Signals metadata is not browser-attested. Browser suspension may delay reminders.
- The script still inspects local rendered status markers; this is not a guarantee of compliance with the [consumer terms](https://openai.com/policies/terms-of-use/) or an exemption from platform limits.

## GPT-6.3 Astra · v0.3.3

Select **GPT-6.3 Astra** by name in Work. The automatic effort selector checks the current model on the reasoning control, a dedicated model button or the selected entry in its popup. It will not change models. If it sees another model or cannot verify the name, it leaves selection to you and skips the draft. This check applies to explicit effort recommendations with automatic reasoning enabled. KEEP, reminders and manual mode do not require model selection.

The expected horizontal slider is Light (0), Medium (1), High (2), Extra High (3), Max (4). Light is a starting position only. The script verifies each step against the selected effort and slider position. A different scale, unexpected change or missing confirmation stops the attempt. Check the live setting before sending, especially if the popup stopped partway through a change. For a new release, review ASTRA, modelIdentity, nativeEffort and the fixtures before changing the pin.

**Firefox model check fixed in v0.3.3.** The previous check read the entire button, including transparent animation labels. Replaying the supplied closed button reproduced the rejection in v0.3.1 and v0.3.2. In particular, Minimal matched the earlier mini exclusion. The trigger now checks the nested `data-model-selection-label="gpt-6.3-astra-wm"` and reads `data-selected-reasoning-effort` independently. An unexpected or duplicate model ID stops the change. The labels in the animation do not establish which efforts the live slider supports.

**Live Firefox/Tampermonkey QA · 2026-12-11 · v0.3.3**

| Transition | Result | Evidence |
| --- | --- | --- |
| High → Max | Passed | The user confirmed Max. The v0.3.3 HUD screenshot shows Ready, Max verified and an unsent draft prepared. |
| Max → Medium | Passed | The user confirmed Medium after the return request. Draft preparation was not independently verified on this leg. |
| Medium → Extra High | Passed | The user confirmed Extra High as the destination after the Medium turn. |

All three live transitions passed on [v0.3.3](https://github.com/sguzman/script-monkey/commit/b70cad19760a6de3083f8196ee29f08c1d65963a). Only CONTINUE and WAITING apply reasoning recommendations. If a project pauses or ends at Extra High or Max, select Medium manually before sending another message.

**Retest.** Update the script, reload the tab, select GPT-6.3 Astra at High and start the dry run. In a disposable conversation, send the following message. Check that the native picker reaches Max and the composer contains an unsent continue draft. Switch back to Medium manually before sending anything to avoid spending a Max turn.

~~~text
Reply with OK and then these two standalone paragraphs exactly, preserving the blank line.

[[REASONING: MAX]]

[[CONTINUE]]
~~~

Repeat with EXTRA_HIGH to check the other expensive target. To check automatic descent without paying for a Max turn, request MEDIUM in a fresh Medium turn and manually select Max during a long countdown before expiry. Restore Medium before sending again. If verification fails, use Tampermonkey → Copy reasoning diagnostic. Check the structural report before sharing.

Run both `node marker.test.cjs` and `node armed-state.test.cjs` in this directory. Prior acceptance records below apply only to their listed versions.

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


### Reasoning feature acceptance — 2026-12-09

Firefox/Tampermonkey, v0.2.15, live user QA:

| Test | Result | Evidence |
| --- | --- | --- |
| High → Medium | PASS | User screenshots show Medium verified in HUD and populated continuation composer. |
| Medium → High | PASS | User screenshots show High verified in HUD and populated continuation composer. |
| KEEP | PASS | User confirmed the KEEP test succeeded and submitted the next turn. |

The v0.2.15 reasoning-selection feature covered Medium, High and Keep only, with automatic effort switching and unsent continuation draft preparation. No automatic submission was added. 110 synthetic regressions passed during v0.2.15 implementation. Other historical QA items outside this feature retain their existing status; no additional live terminal-status test is claimed here. No script update is required for this documentation-only closeout.
