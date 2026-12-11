# LWiki v1 feasibility evidence

Run date: 2026-12-11. Jira: LWIK-1, LWIK-16–18, LWIK-45.

## LWIK-17 · Sites storage and private deployment

**PASS** on an isolated, owner-private ChatGPT Site backed by Cloudflare Workers. The data consisted of a synthetic string and synthetic job states. See the [Worker and migrations](../../spikes/lwik-17/). The private URL and deployment references are in Jira.

| Check | Observed result |
| --- | --- |
| D1 provisioning and migration | Hosted D1 inventory returned `probe_run`, `probe_search` and, after an additive migration, `probe_job`. |
| Owner access | The owner signed in and created run `0a075b58…` from the browser. A reload returned the same run and all four checks were true. |
| Unauthenticated access | An anonymous GET and an anonymous GET with a synthetic identity header both returned HTTP 401. The service endpoint also rejected the request without its separate application secret. |
| D1/R2 content and digest | On owner and service runs, D1 and R2 returned the original UTF-8 payload, the R2 SHA-256 matched D1, and D1 FTS5 found the accented payload using `arvizturo`. |
| Successful redeployment | Release 3 read the service run created in release 2. The same D1 record and R2 object were still readable after restoration of valid source. |
| Failed migration | Deliberately invalid SQL failed with `SQLITE_ERROR`. The previous release continued serving the same D1 record, R2 bytes and hash. The invalid migration was removed from the disposable Site source. |
| R2 deletion | R2 deletion and subsequent absence were confirmed on the service run. D1 still returned the same record and FTS5 result. |

Reproduce by deploying the Worker and `drizzle/` to a disposable, owner-private Site with `d1: "DB"` and `r2: "BUCKET"`. Visit the root page as the owner, create a record, read its status and reload. For independent service checks, use the platform's service authorization and a separate `PROBE_SERVICE_KEY` application bearer secret. Create a synthetic record on `POST /probe/service/write`, check `GET /probe/service/status`, redeploy and compare the run ID. Use a disposable database to test failed publication with a deliberately invalid new migration. After recovery, delete the service test object via `POST /probe/service/delete`.

## LWIK-16 · ChatGPT plan usage

**Local PASS. Hosted BLOCKED.** Native Sites sign-in established the owner's identity and access to storage. The LWiki Site has no verified hosted plan-usage grant. The [OpenAI SIWC guide](https://developers.openai.com/siwc/token-sharing-open-source) directs remotely hosted apps to an interest form. The [self-hosted VM procedure](https://developers.openai.com/siwc/token-sharing-open-source/self-hosted-vms) has distinct credential-management requirements.

- AI Developer Factory informed the Codex-managed authentication trial. Windows `codex exec` and direct `codex app-server` failed at startup with OS error 5 even after moving SQLite state and logs to writable scratch. WSL was unavailable to the executor. These failures occurred before any model request.
- BullShitDetector informed the per-app plan consent, account-scoped model discovery and terminal streaming checks. The local trial used [OpenAI's SIWC DevKit](https://github.com/openai/sign-in-with-chatgpt-devkit/tree/0a36fefeb913055c8c7a1a29b63d82b96b2e841a) for OAuth and model discovery, the official OpenAI Node SDK for inference, and a separate local LWiki grant. Credentials remained in process memory. A raw UUID was rejected. Using a persisted `urn:uuid:` host ID resolved the error.
- The correct account and granted `chatgpt.tokens.use.direct` scope were verified. The account's catalog returned nine visible models including `gpt-6-luna` and `gpt-5.6-luna`. Every call used `gpt-6-luna`. The subscription OAuth route returned `response.completed` and usage counters. No Platform key or local model was used. The revocation endpoint accepted the test refresh-token revocation. Delayed enforcement was outside this test.

## LWIK-18 · Research, concurrency and recovery

| Check | Result |
| --- | --- |
| Strict JSON Schema | Local Luna returned `{"answer":42}` through a completed Responses stream in 1,168 ms. |
| Real web search | A completed search event, the Budapest answer, and a URL citation were received in 4,902 ms. The indexed [parliamentary PDF](https://www.parlament.hu/documents/125505/138409/Fundamental%20law/73811993-c377-428d-9808-ee03d6fb8178#page=4) supports the claim in Article F(1). Direct opening presented a CAPTCHA. |
| Parallel local calls | 1/1, 2/2, 4/4 and 8/8 completed. Group latency ranges were 1,168, 979–1,153, 942–3,134 and 973–1,525 ms respectively. The run did not hit a rate limit or measure a threshold. |
| Usage evidence | All 15 structured completions reported 51 input and 14 output tokens each. The web completion reported 8,659 input and 59 output tokens. The SDK exposed no request ID. The ChatGPT usage dashboard was not checked. |
| Durable checkpoint and targeted recovery | A live D1 service probe recorded jobs 1 and 3 completed with one commit each, and job 2 failed. Separate HTTP requests after the failed deploy observed the persisted state. Two simultaneous retries ended with job 2 completed and one commit. The simulated failure and recovery used synthetic jobs. |
| Browser-close AI workflow, provider expiry and sustained backoff | Not run. These require the integrated job runner, browser client and AI provider. The browser reload in LWIK-17 tested persisted content. |

## Architecture implications

Sites D1, D1 FTS5 and R2 are verified for the storage cases exercised. Local SIWC and Luna are verified for the tested inference operations. The owner selected direct Sites inference as the preferred route. If unavailable, the approved fallback runs the model client on the device currently using LWiki while Sites retains the UI, persistent queue and knowledge base. See the [deployment decision](deployment-decision.md). LWIK-1 remains open pending integrated verification.

## Confluence preflight

The reference wiki root was read at version 9. Two read-only ancestor-search pages returned 100 and 77 unique descendants, for 178 pages including the root. The count is a live source observation. Attachments, transforms and imported output remain pending.
