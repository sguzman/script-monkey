# ChatGPT Auto-Continue Usage Guard — v0.1.1 candidate

Separate replacement for the retired v0.2.15. The original archive and inert legacy URL remain untouched. This candidate is not listed in the active catalog and has **not** passed live Plus-picker QA.

## Install for the single batched QA

[Candidate userscript](https://raw.githubusercontent.com/sguzman/script-monkey/main/userscripts/chatgpt.com/chatgpt-auto-continue-v2/chatgpt-auto-continue-usage-guard.user.js) (Tampermonkey). Disable the old script and reload ChatGPT tabs first. The existing Chat Signals dependency is unchanged. No npm/build required.

Use the [new project prompt](PROMPT.md) as the automation portion of global instructions; keep unrelated personal preferences separately.

## Policy and controls

- Arm an existing conversation. In a reliable idle, historical-finished, or finished state, the script automatically verifies/selects **GPT-6 Luna / Medium / Standard** before the next continuation; if arming during generation, it waits until the response finishes. All choices and verification are independent.
- The only alternate configurations are Luna High, Terra Medium/High, Sol Medium/High, all Standard. From a verified baseline, choose an exact configuration in the HUD and click **Approve once**; confirm the exact one-turn authorization. No assistant marker grants this authorization.
- After verified override selection manually send the next task (or literal `continue`). The first observed new user turn consumes the approval. Restore Luna Medium Standard after that turn finishes, including terminal-status replies, before preparing any further continuation. A session-storage restoration obligation survives reload; approval itself does not. Explicit Stop/Kill suspends every action, including pending restoration; re-arm the original conversation to restore. The script cannot prevent manual sends elsewhere, tab closure, or platform-side changes.
- A HIGH marker with CONTINUE or WAITING pauses and requests human approval; HIGH on INPUT_REQUIRED is just advice. MEDIUM and KEEP both use the baseline for normal automated iteration; KEEP never preserves an expired override. Sol is explicitly one-time, not an automatic fallback.
- Normal continuation keeps the existing validated marker grammar, adaptive waits, persistent arming, conversation Web Lock, notifications, and **unsent** draft preparation. The script never submits a prompt.
- No selector action while generation or unreliable Signals state is observed. No speculative slider index, Default mode, faster speed, unrelated click, repeated automatic selection retries, or substitution if a control/option is absent. Every selection must be read back from exact native control state; explicit Standard evidence is required. Existing draft/attachments and nonempty/busy composers are preserved.
- **Set baseline** is an explicit recovery/cancel action. On an unsuccessful selection, the HUD pauses and asks for a diagnostic rather than continuing.

## Verification

Node syntax check and 112 dependency-free synthetic checks passed:
- 42 inherited status-marker and 13 reasoning-footer cases;
- 7 inherited draft safety checks;
- 25 armed-state regressions (including refusal of unapproved HIGH);
- 15 model/effort/speed selector checks;
- 10 one-turn approval, restoration, failure and reload checks.

Run `node --check chatgpt-auto-continue-usage-guard.user.js`, then `node marker.test.cjs`, `node armed-state.test.cjs`, `node selector.test.cjs`, `node policy.test.cjs`.

**Important limitation:** the cloud browser was signed out. These are synthetic fixtures, not evidence that the newly unified Plus picker exposes the expected native controls. No screenshot-dependent mapping or positional slider assumption was introduced; unsupported layouts fail closed. In the user's live browser, test baseline from the current Sol High selection, then one explicitly approved Terra Medium turn and restoration to baseline; leave no further iterations running if selection cannot be verified. If a control/option is unavailable, use Tampermonkey → **Copy model/effort/speed diagnostic** and provide the resulting bounded structural snapshot. It excludes conversation text, arbitrary text, form values and URLs. One targeted adapter revision can then use actual markup rather than guessing.

## Live finding and targeted v0.1.1 probe (2026-12-16)

The user's v0.1.0 failure snapshot identifies exactly one visible native button with `data-composer-navigation-target="reasoning"`, `data-selected-reasoning-effort="high"`, `aria-label="Select ChatGPT model"`, and `aria-haspopup="menu"`. It has no independent model/speed attribute; the popup was closed. The legacy adapter deliberately rejected this shared trigger. v0.1.1 recognizes that exact observed trigger and opens it once, capturing linked menu structure, allowlisted nested labels and selection attributes, then pauses **without selecting an option**. It does not claim live model or speed switching works.

Update the candidate, reload, and arm (or click Set baseline). After the picker opens and the HUD pauses, copy **model/effort/speed diagnostic** from the Tampermonkey menu. The retained failure snapshot contains the open menu even if the menu closes. No message or model change is needed for this diagnostic. The next adapter change must use that observed open-menu evidence.

## Current state

Candidate and prompt are ready for live QA; do not claim production readiness or add to the active catalog until the picker behavior is verified. Design outline: [REPLACEMENT-DESIGN.md](../chatgpt-auto-continue/REPLACEMENT-DESIGN.md).
