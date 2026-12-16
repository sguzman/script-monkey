# ChatGPT Auto-Continue Usage Guard — v0.1.3 candidate

Separate replacement for the retired v0.2.15. The original archive and inert legacy URL remain untouched. This candidate is not listed in the active catalog and has **not** passed live Plus-picker QA.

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

Node syntax check and 117 dependency-free synthetic checks passed:
- 42 inherited status-marker and 13 reasoning-footer cases;
- 7 inherited draft safety checks;
- 25 armed-state regressions (including refusal of unapproved HIGH);
- 18 model/effort selector checks;
- 11 one-turn approval, restoration, failure and reload checks.

Run `node --check chatgpt-auto-continue-usage-guard.user.js`, then `node marker.test.cjs`, `node armed-state.test.cjs`, `node selector.test.cjs`, `node policy.test.cjs`.

**Important limitation:** the user has supplied actual closed and open picker diagnostics, but the v0.1.2 switching behavior is not live-verified yet. Fixtures verify the bounded adapter rather than pretending to be live QA. A native Standard speed setting has not yet been observed. If no explicit setting is available, the script pauses and never prepares a continuation. Do not test an expensive override just for QA; use it only for an approved real task after the baseline works.

## Live finding and targeted v0.1.1 probe (2026-12-16)

The user's v0.1.0 failure snapshot identifies exactly one visible native button with `data-composer-navigation-target="reasoning"`, `data-selected-reasoning-effort="high"`, `aria-label="Select ChatGPT model"`, and `aria-haspopup="menu"`. It has no independent model/speed attribute; the popup was closed. The legacy adapter deliberately rejected this shared trigger. v0.1.1 recognizes that exact observed trigger and opens it once, capturing linked menu structure, allowlisted nested labels and selection attributes, then pauses **without selecting an option**. It does not claim live model or speed switching works.

The v0.1.1 expanded capture confirms the root menu is both controlled and labelled by the shared trigger. It contains model radio items for GPT-6 Luna, GPT-6.1 Terra, GPT-6.2 Sol and Default (checked despite the closed Sol High label); a horizontal effort slider with observed range 0–4 and current High at 2; and one submenu trigger with no allowlisted label. There was no Standard speed evidence.

## v0.1.2 implementation

The unified adapter selects the exact explicit model radio and verifies its checked state, then adjusts reasoning using the selected effort label and verifies readback. v0.1.3 removes speed selection, speed verification, and speed submenu navigation. Speed remains entirely under user control. Before an approved override, the baseline is reverified.

**Live test:** update, reload, and click Arm after the current response completes (if already armed and paused, click Set baseline). No message is needed. Check whether the HUD reports Luna Medium verified. If it pauses, send the retained **Copy model/effort/speed diagnostic**. This will reveal exactly what happened, including any expanded submenu. Do not use a higher model just to test.

## v0.1.3 speed policy

Speed is entirely user-controlled. The script never opens speed submenus, selects speed options, or checks speed as a condition of continuation. Set Normal manually in ChatGPT. Model selection may affect platform defaults; the script cannot guarantee or verify speed. Live model and reasoning switching has been observed by the user; the revised no-speed flow still needs one live confirmation.

## Current state

Candidate and prompt are ready for live QA; do not claim production readiness or add to the active catalog until the picker behavior is verified. Design outline: [REPLACEMENT-DESIGN.md](../chatgpt-auto-continue/REPLACEMENT-DESIGN.md).
