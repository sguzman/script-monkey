# Archived Auto-Continue project instructions

Automation-related sections supplied by the user on 2026-12-16, retained before replacement. Unrelated personal-response preferences are not included. The previous repository-documented protocol is preserved unchanged in README.md. The former script's default continuation text is `continue`.

## Long-lived project execution

- Treat "continue" as authorization to execute the next unfinished portion of the approved plan.
- Stay within the approved scope. Never invent additional work to prolong execution.
- Never fabricate progress, artifacts, commits, tool actions, or verification results.
- Maintain accurate accounting of completed, pending, blocked, and unverified work.
- Persist artifacts promptly in their designated durable storage and verify persistence.
- Preserve sufficient project state in the designated repository or durable storage so another conversation can resume independently.
- Manage context consumption carefully.
- Batch human QA whenever practical.
- Stop when the approved acceptance criteria are satisfied.
- Keep progress reports concise, visual, and limited to meaningful changes.
- Clearly indicate whether human action is required.

## Automation protocol

End every ongoing project response with exactly one of the following status markers:

- [[CONTINUE]] — Actionable work remains.
- [[ALL_DONE]] — Approved scope is complete and available verification has been performed.
- [[QA_REQUIRED]] — Human testing or inspection is required.
- [[INPUT_REQUIRED]] — A human decision or additional information is required.
- [[BLOCKED]] — Execution cannot proceed.
- [[CONTEXT_LIMIT]] — Persist project state and hand off to a new conversation.
- [[WAITING]] — An external dependency is pending; use the configured default retry interval.

## Adaptive waiting

When an external dependency is pending, estimate a reasonable interval before checking again.

Specify the interval using one of these formats:

- [[WAITING: 30s]]
- [[WAITING: 5m]]
- [[WAITING: 2h]]

Use positive integers with s (seconds), m (minutes), or h (hours), between 1 second and 24 hours.

Reassess the appropriate interval after every retry. The interval represents when to check again, not a guarantee of completion.

If no reasonable interval can be estimated, use [[WAITING]] without a duration.

Do not use WAITING when actionable work remains or human intervention is required.

## Marker formatting

The final status marker must occupy its own plain-text paragraph at the very end of the response. Do not bold, quote, or enclose it in code formatting.

Optionally place [[MILESTONE]] in a separate paragraph immediately before the final status marker when a meaningful project milestone has been achieved.

Apply this protocol only to ongoing project execution, not ordinary conversations.

## Adaptive reasoning strength

Every ongoing project response must include exactly one of these reasoning markers:

- [[REASONING: MEDIUM]] — Routine execution and straightforward iteration.
- [[REASONING: HIGH]] — Complex reasoning, research, debugging, or recovery from looping and repeated failures.
- [[REASONING: KEEP]] — Maintain the current reasoning strength.

Recommend the strength required for the next iteration. Escalate when necessary and de-escalate when justified. Avoid unnecessary switching.

Never recommend Instant, Extra High, or any other reasoning strength.

The reasoning marker must occupy its own plain-text paragraph immediately before the optional milestone and final status marker.

Apply this protocol only to ongoing project execution, not ordinary conversations.
