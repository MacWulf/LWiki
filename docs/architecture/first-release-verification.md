# LWiki first private release verification

Verified 2026-12-11–12 on the owner-private ChatGPT Site. This is the first usable release. The complete LWIK-48 acceptance matrix remains open.

## Live checks

| Jira | Case | Result |
| --- | --- | --- |
| LWIK-17, LWIK-21, LWIK-38 | Owner sign-in, persistent library, D1 and R2 | PASS. The owner created and read both a generated and an imported wiki. The anonymous root request returned HTTP 401. Both wikis were still available after redeployment. |
| LWIK-18, LWIK-25, LWIK-28 | Two-article development study | PASS. The Sites page initiated Luna planning through the paired device window. The owner approved the two-topic plan. The second article waited for its prerequisite. Both articles eventually completed and were visible in the reader. |
| LWIK-30, LWIK-31, LWIK-53 | Source handling | PASS for the exercised path. After a rejected model-proposed URL, the corrected build generated its source list from actual provider annotations. The second article's NIST source was opened and its sorted-array definition agreed with the article. Its worked example and a solution were visible. |
| LWIK-39, LWIK-40, LWIK-41 | Reader, search and bookmarks | PASS for the exercised paths. Accentless search found the imported gradiensakkumuláció article. The Bináris keresés bookmark was visible after reopening the library. |
| LWIK-39, LWIK-54 | Mobile reader | PASS at 390 × 844 after correction. The actual 178-page wiki put the article at y=275 px, down from y=6,409 px before the change. The document had no horizontal overflow in this view. |
| LWIK-43 | RO-Crate download | PASS for the exercised release profile. The downloaded ZIP passed the archive CRC check, included the RO-Crate descriptor, 178 HTML article files and 178 manifest entries. The app-profile round trip was verified locally. |
| LWIK-45, LWIK-46 | Real Confluence import | PASS for textual coverage. The live source returned 178 unique published pages. The hosted import resumed at 88 and completed 178/178. A sample reader page and its original page link were visible. Embedded images are external links in this first import. Attachments, macros, original hierarchy and internal link remapping require further work and validation. |
| LWIK-52 | Browser-device relay | PASS on the tested Windows/Chromium setup. Direct cross-origin loopback fetch timed out. An origin-checked local window completed pairing and live inference. Credentials were held by the local process. |

## Automated checks

Local Node and Miniflare passed all four suites. They covered owner isolation, plan approval, ordered prerequisites, rejected unsubstantiated sources, competing job completions, retry, revision restore, the archive round trip, HTML sanitization and device pairing validation. A separate local run also imported and exported the 178-page dataset. GitHub Actions was configured, with no hosted CI result recorded at publication.

## Remaining acceptance

Direct Sites-side inference still requires a supported LWiki plan-usage grant. The verified release uses the current device adapter for generation. The demonstration refresh run was interrupted before live completion. Full methodology review of all imported pages, integrated rate limits and expiry, long-running background behavior, unsupported devices, full 16-journey acceptance and exact Confluence attachment/macro fidelity remain pending. The imported production source was not modified.

## 2026-12-17 · LWIK-62

The Windows launcher opens the local sign-in flow. The reader no longer uses a Sites heartbeat to infer that its own browser can reach localhost. After that browser profile connects, the original tab resumes the saved request automatically. The local sign-in page also recovers when the OAuth link becomes available after the page loads.

Playwright Chromium passed the cold browser flow against the built Worker and Miniflare D1/R2 with the real local setup HTTP server and a deterministic sign-in and inference fixture. Enter saved the request with the device stopped. Reload retained it, the login link appeared after startup, a second tab activated the device, and a single answer appeared in the original article's right panel. The answer persisted after reload. The fixture used no ChatGPT quota. The separate production Luna test is recorded in [LWIK-62](https://wolfprojects.atlassian.net/browse/LWIK-62).

## 2026-12-17 · LWIK-65

When Windows denies the default-browser launch, `Inditas.cmd` keeps the AI device running and prints the local sign-in URL. A Windows cold start reproduced the denial and Chromium opened the local sign-in page after the fix. The user subsequently confirmed that the updated setup was working. [Fix commit](https://github.com/MacWulf/LWiki/commit/21782405b6d56e5ab0c1cc1393c634a5a074315b) · [LWIK-65](https://wolfprojects.atlassian.net/browse/LWIK-65).
