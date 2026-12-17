# LWiki v1 deployment decision

2026-12-11. Jira LWIK-1, LWIK-16, LWIK-18 and LWIK-19. The owner approved the priority and fallback below. The storage and provider components have [live evidence](feasibility-evidence.md). The integrated release gate is open.

## Primary deployment

ChatGPT Sites hosts the web UI, application services and durable workflow, with D1 and R2. Use a Sites-compatible subscription-backed AI integration only after LWiki has a documented, eligible hosted grant. Sites owner authentication has been verified. OpenAI describes a separate process to request remotely hosted plan usage. No hosted LWiki grant was available for the probe. [OpenAI SIWC overview](https://developers.openai.com/siwc/token-sharing-open-source).

On 2026-12-17, OpenAI acknowledged receipt of LWiki's request for hosted Sign in with ChatGPT and ChatGPT plan usage. Access remains pending. Integrate the hosted OAuth flow only from the grant's registered callback, scopes and token-handling contract. Keep authorization per LWiki user, and verify Luna entitlement and usage attribution before releasing the hosted assistant. [LWIK-16](https://wolfprojects.atlassian.net/browse/LWIK-16).

The browser handles the ZIP structure and size checks before uploading imports. Sites still performs authoritative validation and persistence. The browser worker is served by Sites and starts on demand.

A future hosted grant must pass account model discovery, structured outputs, source annotations, explicit usage attribution, concurrency, renewal and durable workflow recovery with `gpt-6-luna`. The production setup must stay within the existing subscription. Reassess future Sites hosting allowances before charging could occur. [Sites usage and cost](https://learn.chatgpt.com/docs/sites/usage-and-cost).

## Approved fallback

Keep the same Sites UI, wiki storage and durable workflow. Run only the AI adapter on the device from which the owner is using LWiki. The local process obtains its own user-approved SIWC session through the documented loopback flow and sends requests directly to OpenAI. Keep OAuth tokens in the local trust boundary, use an OS-backed secret store for persistent login, and give the browser only job-specific data and results. Reuse the OpenAI DevKit and official Node SDK where their license and runtime allow. Use the tested `gpt-6-luna` model when present in the account catalog.

The browser-to-device transport is an implementation choice pending its real acceptance test. An initial candidate is an origin-checked, session-bound connection to the user's own loopback adapter. Exercise browser local-network permission, client discovery, origin and nonce validation, and device launch or disconnect UX before selecting it. Sites remains the authority for user authorization, job leasing, checkpoints, retries and commits. Use the signed-in browser's existing same-origin Sites session for job reads and result writes. Keep the local adapter restricted to AI requests from the paired Site, with no generic command execution or filesystem access. No always-on remote service is required for the fallback design.

When the user closes the page or disconnects the device, persist jobs and surface their actual state. Resume from durable checkpoints when an eligible active device returns. Uninterrupted background inference remains a separate platform capability. Where a local provider is unavailable, the Site continues serving readable and searchable content. Validate desktop support first and report device/browser coverage from actual tests.

## Integrated go/no-go evidence

1. On an owner-authenticated private Site, create a synthetic job and run it with Luna on the device that opened the page.
2. Check model discovery, stream completion, strict JSON, source links and account usage. Verify that the Sites deployment, browser storage and application logs contain no OpenAI credentials.
3. Verify denial of unpaired requests and user or origin mismatches. Ensure the API accepts only job-scoped input and validated output.
4. Interrupt the browser and the local adapter independently. Open again, reclaim the lease and finish the job. Concurrent retries must publish one revision.
5. Verify the active device unavailable state and previously generated content. Measure continuous background behavior separately.
6. Run the full release acceptance on the chosen supported topology, including a new wiki and the Confluence migration.

The software architecture remains provisional wherever the chosen route has yet to pass these cases.
