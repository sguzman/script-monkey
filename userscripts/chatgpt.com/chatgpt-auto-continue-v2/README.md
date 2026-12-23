# ChatGPT Auto-Continue Usage Guard — v0.1.12

[Install/update userscript](https://raw.githubusercontent.com/sguzman/script-monkey/main/userscripts/chatgpt.com/chatgpt-auto-continue-v2/chatgpt-auto-continue-usage-guard.user.js) in Tampermonkey. Reload ChatGPT and arm the conversation. The Chat Signals dependency and storage keys remain unchanged.

## Baseline and one-turn requests

- GPT-6 Luna / High is the baseline. The guard restores it after a one-turn override and after a fresh completion without a valid project footer.
- The HUD's **Extra High for next turn** button explicitly selects Luna Extra High for one manually submitted turn. The guard restores High after completion or cancellation. **Set baseline** cancels an unused override.
- Automatic CONFIG footers retain the six pairs listed in [PROMPT.md](PROMPT.md). Extra High and Max cannot be selected by a CONFIG footer. Max is never selected by the guard.
- Missing, unsupported, malformed, duplicate, quoted or conflicting CONFIG values resolve to the baseline. CONTINUE and WAITING may prepare an unsent draft after verification. Existing drafts and attachments are preserved.
- The restoration obligation survives reload or navigation. Re-arm the original conversation if restoration is pending. Speed remains user-controlled and is never selected or verified by the script.
- Selection requires a uniquely owned native picker and exact model/effort readback. Close the picker manually if prompted. Genuine failures pause continuation until recovery.

Use [PROMPT.md](PROMPT.md) for the automation portion of your custom instructions, preserving unrelated preferences.

## Verification

Run `node --check chatgpt-auto-continue-usage-guard.user.js`, then `node marker.test.cjs`, `node selector.test.cjs`, `node armed-state.test.cjs`, and `node policy.test.cjs`.

The v0.1.12 changes are covered by synthetic tests, including manual Extra High selection, restoration to High, and failure to persist the restoration obligation. Live Firefox verification of the new HUD control remains pending. Earlier versions verified the native picker paths in Firefox.
