# Blogify security model

## Scope and assumptions

Protect private drafts, login credentials, signing keys, reader data and the integrity of published content. Consider anonymous clients, authenticated users trying to access another account, malicious content and accidental configuration mistakes. A compromised Docker host, a malicious administrator and large distributed denial-of-service attacks are outside the protections described here.

A browser reaches Nginx, which serves React and forwards API requests to Express. Express authenticates, validates and authorizes requests before querying PostgreSQL. Database migrations run under the backend database identity. Use a separate, less privileged application role before a public deployment. The bundled database initializes the application login as the PostgreSQL bootstrap user.

## Controls and remaining risks

| Risk | Current control | Remaining work |
|---|---|---|
| Private posts exposed through IDs | Owner filters apply to direct reads, feeds and counts. Drafts cannot receive new ratings or comments. | Keep every new query covered by the two-account tests. |
| Unauthorized edits | SQL predicates check ownership. Post authors can remove comments but cannot edit another person's words. | Add audit records for moderation. |
| SQL injection | Bound query parameters, validated IDs and bounded text fields. | Keep identifiers and sorting rules under application control. |
| Stored cross-site scripting | React renders post titles, body text, names and comments as text. The HTML policy limits scripts to the same origin. | Do not introduce raw HTML sinks. Review any future Markdown or rich-text renderer separately. |
| Login abuse | Passwords use bcrypt. Express counts failed logins per email and IP plus a wider network limit. Nginx limits bursts. | Shared gateways can affect other clients. Replica counters are independent. |
| Credential exposure | Server settings are validated before startup. Only the production proxy has a host port. Optional database TLS verifies the certificate and hostname. | Terminate HTTPS, configure trusted proxy addresses, use a managed secret store and enable verified TLS for remote databases. |
| Vulnerable dependencies | CI builds from lockfiles and pinned images, audits dependencies and scans application images. | Refresh pins and review findings. Passing a scan cannot rule out unknown vulnerabilities. |

## Session decision

The current SPA keeps a seven-day bearer JWT and display information in localStorage. This preserves login after reload and the existing API client contract. The Axios client restricts the token to the configured API origin. The backend checks the signature and expiry. The cached display information is never an authorization decision.

Any script running in the application origin can read localStorage. A stolen token can be replayed until expiry. Logout removes the local copy and refreshes other tabs, but does not revoke tokens on the server. Avoid shared browser profiles. If a signing key is compromised, replace it in every replica and restart them together. This invalidates sessions signed by the old key.

Before exposing sensitive accounts, use shorter sessions and a revocation strategy. Moving browser authentication to Secure, HttpOnly, SameSite cookies would restrict direct JavaScript access and require explicit CSRF controls. See the [OWASP storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#storage-apis).

## Verification

- The configuration tests check missing and malformed settings, URL conflicts and TLS flags.
- The API checks use separate users for access control. Nginx checks cover CORS, headers and rate limits.
- The browser test writes harmless HTML-shaped text, reloads the post, checks the rendered text and verifies logout across two tabs. It checks representative fields, not all possible XSS paths.
- From the frontend directory, run `npm ci` and `node test/browser-security.mjs` with Chrome installed and a disposable Compose stack at `http://localhost:5173`. This creates test records. Never use a database containing real user data for this test.
