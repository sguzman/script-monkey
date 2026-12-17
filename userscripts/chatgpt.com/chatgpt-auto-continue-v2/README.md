# ChatGPT Auto-Continue Usage Guard — v0.1.6 candidate

Separate replacement for the retired v0.2.15. The original archive and inert legacy URL remain untouched. This candidate is not listed in the active catalog and v0.1.3 passed live Luna Medium baseline selection, but live overrides failed with a picker opening timeout. v0.1.4 opened the picker live but falsely rejected the baseline because its model label disappears when open. v0.1.5 passed live Luna High selection, but a subsequent selector transaction reported inability to close the verified picker. v0.1.6 addresses the closure failure and separates selector errors from marker errors. All six permitted model/effort configurations have passed live selection across v0.1.3, v0.1.5 and v0.1.6.

## Install for the single batched QA

[Candidate userscript](https://raw.githubusercontent.com/sguzman/script-monkey/main/userscripts/chatgpt.com/chatgpt-auto-continue-v2/chatgpt-auto-continue-usage-guard.user.js) (Tampermonkey). Disable the old script and reload ChatGPT tabs first. The existing Chat Signals dependency is unchanged. No npm/build required.

Use the [new project prompt](PROMPT.md) as the automation portion of global instructions; keep unrelated personal preferences separately.

## Policy and controls

- Arm an existing conversation. In a reliable idle, historical-finished, or finished state, the script automatically verifies/selects **GPT-6 Luna / Medium** before the next continuation; if arming during generation, it waits until the response finishes. Only model and reasoning are selected and verified.
- The only alternate configurations are Luna High, Terra Medium/High, Sol Medium/High, speed unchanged. From a verified baseline, choose an exact configuration in the HUD and click **Approve once**; confirm the exact one-turn authorization. No assistant marker grants this authorization.
- After verified override selection manually send the next task (or literal `continue`). The first observed new user turn consumes the approval. Restore Luna Medium after that turn finishes, including terminal-status replies, before preparing any further continuation. A session-storage restoration obligation survives reload; approval itself does not. Explicit Stop/Kill suspends every action, including pending restoration; re-arm the original conversation to restore. The script cannot prevent manual sends elsewhere, tab closure, or platform-side changes.
- A HIGH marker with CONTINUE or WAITING pauses and requests human approval; HIGH on INPUT_REQUIRED is just advice. MEDIUM and KEEP both use the baseline for normal automated iteration; KEEP never preserves an expired override. Sol is explicitly one-time, not an automatic fallback.
- Normal continuation keeps the existing validated marker grammar, adaptive waits, persistent arming, conversation Web Lock, notifications, and **unsent** draft preparation. The script never submits a prompt.
- No selector action while generation or unreliable Signals state is observed. No speculative slider index, Default mode, faster speed, unrelated click, repeated automatic selection retries, or substitution if a control/option is absent. Every selection must be read back from exact native control state; speed is never inspected or changed. Existing draft/attachments and nonempty/busy composers are preserved.
- **Set baseline** is an explicit recovery/cancel action. On an unsuccessful selection, the HUD pauses and asks for a diagnostic rather than continuing.

## Verification

Node syntax check and 199 dependency-free synthetic checks passed on v0.1.6:
- 42 inherited status-marker and 13 reasoning-footer cases;
- 7 inherited draft safety checks;
- 25 armed-state regressions (including refusal of unapproved HIGH);
- 27 model/effort selector checks (including the open-trigger label omission, closed-label mismatch, non-focusable closure row, refused dismissal, and drift regressions);
- 12 one-turn approval, restoration, failure, reload and selector-status checks;
- 72 additional unified-picker transitions (all 36 start/target pairs across six allowed configurations, at two mock speed values; no submenu or speed interaction).

Run `node --check chatgpt-auto-continue-usage-guard.user.js`, then `node marker.test.cjs`, `node armed-state.test.cjs`, `node selector.test.cjs`, `node policy.test.cjs`.

**Live verification:** Luna Medium and Luna High were confirmed in v0.1.3 and v0.1.5 respectively. In v0.1.6, the user confirmed Terra High, Terra Medium, Sol Medium and Sol High using the matching HUD and native composer, including explicit baseline recovery between successive approvals. Automatic post-turn restoration is covered by synthetic tests but has not yet been confirmed live. Speed remains user-controlled and is never inspected.

## Live finding and targeted v0.1.1 probe (2026-12-16)

The user's v0.1.0 failure snapshot identifies exactly one visible native button with `data-composer-navigation-target="reasoning"`, `data-selected-reasoning-effort="high"`, `aria-label="Select ChatGPT model"`, and `aria-haspopup="menu"`. It has no independent model/speed attribute; the popup was closed. The legacy adapter deliberately rejected this shared trigger. v0.1.1 recognizes that exact observed trigger and opens it once, capturing linked menu structure, allowlisted nested labels and selection attributes, then pauses **without selecting an option**. It does not claim live model or speed switching works.

The v0.1.1 expanded capture confirms the root menu is both controlled and labelled by the shared trigger. It contains model radio items for GPT-6 Luna, GPT-6.1 Terra, GPT-6.2 Sol and Default (checked despite the closed Sol High label); a horizontal effort slider with observed range 0–4 and current High at 2; and one submenu trigger with no allowlisted label. There was no Standard speed evidence.

## v0.1.2 implementation

The unified adapter selects the exact explicit model radio and verifies its checked state, then adjusts reasoning using the selected effort label and verifies readback. v0.1.3 removes speed selection, speed verification, and speed submenu navigation. Speed remains entirely under user control. Before an approved override, the baseline is reverified.

**Live test:** update, reload, and click Arm after the current response completes (if already armed and paused, click Set baseline). No message is needed. Check whether the HUD reports Luna Medium verified. If it pauses, send the retained **Copy model/effort/speed diagnostic**. This will reveal exactly what happened, including any expanded submenu. Do not use a higher model just to test.

## v0.1.3 speed policy

Speed is entirely user-controlled. The script never opens speed submenus, selects speed options, or checks speed as a condition of continuation. Set Normal manually in ChatGPT. Model selection may affect platform defaults; the script cannot guarantee or verify speed. The user observed the v0.1.3 baseline-ready HUD and native Luna Medium composer.

## Current state

v0.1.3 baseline is live-verified; v0.1.3 override QA failed, with Luna High timing out opening the unified picker after approval. v0.1.4 removes the separate preflight open/close cycle and verifies the baseline radio and effort in the same owned menu as the override. The override uses a focused native Enter keyboard action after the HUD confirmation; the ordinary baseline's first pointer-opening path is retained. Reopens use the focused keyboard action. A refused opening fails closed on a single bounded attempt. Live v0.1.4 successfully opened the picker but rejected the baseline. The supplied December 16 diagnostic showed an open trigger with no model label, an exact Luna radio checked, and the medium effort attribute. v0.1.5 checks the exact checked radio and effort attribute in the owned open menu; initial approval and final closed verification still require the exact closed model and effort. The diagnostic-derived fixture reproduced the v0.1.4 error before the fix, then passed with v0.1.5. No speed or submission policy changes. Live v0.1.5 Luna High override selection succeeded. The subsequent HUD reported 'Could not close the verified native picker.' A mock whose radio rows refuse focus reproduces that exact v0.1.5 error. v0.1.6 dismisses the owned menu itself with one Escape key event, with no row focus or speed interaction. If dismissal does not succeed, the selector waits for the user to close the menu and verifies the exact closed model and effort before issuing a ready receipt; drift or ambiguous state blocks selection. Selector failures now display 'Model selection paused' with explicit baseline recovery instructions instead of the marker-error status. Successful v0.1.6 closed-picker readbacks were observed for every Terra and Sol override. Automatic post-turn restoration remains unverified. To check selection without submitting prompts, arm after a completed turn, ensure the composer is empty, click Set baseline and await verification. All six model/effort selection configurations have now been tested live. No further selection-only QA is requested. If the picker remains open with the close instruction, close it with Esc and allow final readback. For each, select the configuration in the HUD, click Approve once and confirm, verify the native composer, then click Set baseline and await verification before the next selection. No messages need to be submitted for this selection-only QA. Finish at baseline. Automatic post-turn restoration is a separate check. Observe the baseline after an ordinary approved override response completes; do not submit an extra high-cost prompt solely for QA. Do not add to the active catalog until the agreed QA is complete. Design outline: [REPLACEMENT-DESIGN.md](../chatgpt-auto-continue/REPLACEMENT-DESIGN.md).
