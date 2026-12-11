# LWiki v1 — Technical research and feasibility (2026-12-11)

Status: PARTIAL / hosted AI gate not yet proven. Objectives and acceptance criteria are binding; implementation choices are replaceable. No paid API fallback, local AI model, or additional paid service.

## Evidence and route selection
- Existing personal projects: owner reports two working subscription-based flows. AI Factory documentation/manifest describes official Codex SDK, managed sessions and WSL-based execution; BSD README and Android build manifest describe on-device Plan Flow and an independently configured approved release client. These are precedent for reuse of provider contracts, stream parsing, auth lifecycle, error classification and test patterns; neither proves hosted Sites compatibility. Initial code search returned no matches, but direct repository tree and source-file reads subsequently verified both provider implementations. Fresh live executions were not performed. The Codex path uses official AsyncCodex login, managed runtime ownership, dynamic visible model discovery and documented real authenticated execution/cancellation/resume evidence. The mobile path uses official Java SDK Responses streaming, fresh account-scoped grant and model validation, actual web events and citation annotations, structured response validation, terminal refresh-error handling and targeted retry tests. Preview fixtures are not live-account tests. Reuse these contracts and proven practices, not Android or WSL code in the Worker. Do not copy private code or restricted-license assets into this public repo.
- Direct Sites-hosted plan usage: preferred if authorized. Official SIWC overview distinguishes identity from optional plan access for eligible Responses calls, documents locally hosted OSS flows and refers remotely hosted apps to an interest form. A private self-hosted VM procedure is documented separately; it is not evidence that a managed Workers runtime qualifies. Verify approval and runtime capability before attempting production auth.
- Official Codex SDK/app-server: viable precedent where a supported execution host exists. A native child process/WSL runtime is not assumed to be available in Sites. A separately running, owner-controlled gateway may be evaluated only if needed, with a supported private tunnel/host and no extra cost. This would add a dependency on an always-available host; no local AI model. Do not adopt automatically.
- Direct provider integration: evaluate the official JavaScript/TypeScript OpenAI SDK using an authorized hosted SIWC grant. Preview requests must stream with store:false; carry input context explicitly because background, conversation and previous_response_id are unsupported in the documented HTTP preview. Only response.completed proves completion; persist terminal failures and partial results separately. Discover models and tools rather than assume availability. Web research depends on model/account availability. Hosted MCP, image generation, Code Interpreter and file search are not supported by this preview; expose local function dispatch only where the provider allows it. Deterministic examples must be tested through an actual supported execution path or reported as unverified/blocked. No undocumented endpoint or credential borrowing.
- MCP: expose core capabilities through an optional thin adapter; external ChatGPT tool calls are distinct from inference initiated in a site. Do not rely on legacy sampling: July 2026 MCP revision changed the server-to-client lifecycle to multi-round-trip input_required and sampling is deprecated. Verify actual client capability and permitted unattended usage. No assumption of continuous unattended model calls.
- Subscription API credits: official docs currently limit benefit to eligible Pro and Business plans, not Plus. Do not use purchased credits, enable recharge or upgrade subscription as fallback.
- Sites official example uses vinext/Vite and Worker-compatible ESM, Drizzle and D1 binding; R2 must be proven in the actual deployment. Site version restoration restores code, not database or attachments; implement application-level backup/restore. Scheduled tasks cannot inherit a visitor's app permissions; verify checkpoint/runner semantics separately.
- D1 supports FTS5; test actual bindings and migrations. Keep plain text projection in D1, content objects in R2; reconstruct index from canonical export instead of relying on raw database dumps.
- RO-Crate 1.2 stable: HTML files + metadata descriptor, root dataset and linked payload entities; ZIP packaging and LWiki extension profile. Full roundtrip requires application-specific state, not just standard compliance.

## Reuse-first shortlist
Selection is provisional; exact compatible version pin, dependency audit and Worker/browser integration proof precede production use.
| Capability | Candidate | License / evidence | Alternative |
|---|---|---|---|
| Sites starter | vinext + React/TS | MIT (vinext upstream) | Supported Sites starter, minimal React/Vite |
| Storage | Drizzle + D1/R2 binding | Apache-2.0 (Drizzle) | Direct parameterized D1 SQL |
| Search | D1 SQLite FTS5 | D1 official support | MiniSearch if binding limitations |
| Accessible UI | Radix primitives | MIT | Existing starter components |
| Graph | Cytoscape.js | MIT | Existing accessible graph component |
| Math | KaTeX | MIT | MathJax |
| Diagrams | Mermaid | MIT | Safe SVG renderer |
| HTML sanitization | DOMPurify | Apache-2.0 OR MPL-2.0 | Worker-compatible allowlist sanitizer; server path requires proof, DOMPurify needs DOM |
| Structured outputs | Ajv | MIT | Zod / native JSON schema validation |
| ZIP | fflate | MIT | zip.js if streaming/memory needs |
| HTML->Markdown | Turndown | MIT | Existing conversion tooling |
| MCP | official SDK | version/license and transport compatibility to verify | direct core tool registry |
| Unit/E2E | Vitest/Playwright | version/license/runtime to verify | starter's existing test runner |
Use existing graph algorithms, schema validators, ZIP readers and sanitizers. Avoid vector database, multi-agent framework, custom auth or microservices absent measured necessity.

## Actual tests
Local Python SQLite 3.46.1: FTS5 unicode61 remove_diacritics 2 found Hungarian accented title with unaccented query: PASS. Guarded UPDATE ... RETURNING claimed once; reopen persisted running status; independent job completed; explicit requeue then second attempt succeeded: PASS. In-memory ZIP included HTML, SVG, state JSON and RO-Crate metadata; payload SHA256 and state equality after reading: PASS. These are local feasibility samples, not D1/R2 bindings, full export/import product test or formal RO-Crate validation. No real model calls initiated, no OAuth credentials accessed, no live Sites deployed. Current chat lacks authorized Sites deployment/runtime and existing session access: hosted inference, live research/citations, model discovery, tool calls, concurrency, refresh/revocation, D1/R2 and resume after browser close remain NOT RUN/BLOCKED. No claim of production GO.

## Live acceptance protocol
1. Establish authorized subscription-backed path (direct eligible SIWC or approved equivalent); capture model list, consent, real model completion and usage attribution without secrets. Do not buy credits or use undocumented endpoints.
2. Run structured generation plus real web search yielding verifiable URLs. Check declared tool support, error handling, model selection, 1/2/4/8 parallel independent requests, throttling and retry. Record actual status, latency and sanitized request IDs.
3. Deploy disposable private site, prove D1 migrate/write/read and R2 put/get/delete, FTS5, publish/restart and guarded durable job claim. No destructive migration on user data.
4. Trigger 3 tasks with one synthetic error; repair and resume after reload/closure; establish whether execution continues or only resumes. Check auth expiry and no duplicate commit. Verify private access, redacted logs and no extra bill.
5. GO only if required user experience is proven. If direct route fails, evaluate supported gateway/ChatGPT plugin path against UX and cost requirements; escalate any material operational dependency. Keep architecture conditional until then.

## Primary sources (checked 2026-12-11)
- https://developers.openai.com/siwc/token-sharing-open-source
- https://developers.openai.com/siwc/token-sharing-open-source/self-hosted-vms
- Official SIWC Responses preview capability/limitations and streaming documentation linked from the overview above.
- https://developers.openai.com/api/docs/guides/chatgpt-api-credits
- https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites
- https://developers.openai.com/showcase/idea-intake
- https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites (search result available; full page fetch unavailable)
- https://blog.modelcontextprotocol.io/posts/2026-07-28/
- https://ts.sdk.modelcontextprotocol.io/v2/servers/input-required
- https://developers.cloudflare.com/d1/sql-api/sql-statements/
- https://developers.cloudflare.com/d1/best-practices/use-indexes/
- https://developers.cloudflare.com/workers/platform/limits/
- https://www.researchobject.org/ro-crate/specification/1.2/
- https://github.com/cloudflare/vinext ; https://github.com/drizzle-team/drizzle-orm ; https://github.com/radix-ui/primitives ; https://github.com/cytoscape/cytoscape.js ; https://github.com/KaTeX/KaTeX ; https://github.com/mermaid-js/mermaid ; https://github.com/cure53/DOMPurify ; https://github.com/ajv-validator/ajv ; https://github.com/101arrowz/fflate ; https://github.com/mixmark-io/turndown

Private project evidence and detailed repo pointers remain in private Jira LWIK-1 rather than copied here.
