# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository. The README covers features and the user-facing setup; this file records how the project is built, the decisions behind it, and the rules to keep.

## Project

**OutSystems Online Helper**: a public React web app where anyone asks an OutSystems question and gets documentation, videos, articles and Q&A from across the web.

- Repo: https://github.com/rmlp1983/OutSystems-Online-Helper (public, default branch `main`)
- Hosting target: **Vercel** (frontend + one serverless function). Not deployed yet; see Status.
- Owner's goals: React with coding and architecture best practices, polished styling, light and dark mode, free services only.

## Commands

```bash
npm install
npm run dev            # Vite dev server; also serves /api/search (see "Local API")
npm run build          # tsc -b && vite build → dist/
npm run check          # format:check + lint + typecheck + test (CI runs this plus build)
npm test               # vitest run   (npm run test:watch to keep watching)
npm run lint           # oxlint
npm run format         # prettier --write .
npm run typecheck      # tsc -b over all three tsconfig projects
```

Before every commit, run `npm run format` and then `npm run check`. CI (`.github/workflows/ci.yml`) fails on any Prettier difference.

## Architecture

```
Browser (React) ─► GET /api/search?q=…  ─► api/search.ts (Vercel Function, Web Request/Response)
                                            └─ server/handler.ts       validate → rate-limit → searchAll → JSON + Cache-Control
                                               └─ server/searchService.ts  Promise.allSettled over providers, timeout,
                                                                           de-duplicate by URL, per-source status, in-memory cache
                                                  ├─ providers/tavily.ts         docs/articles/forums + quick answer (1 credit/search)
                                                  ├─ providers/youtube.ts        videos (100 quota units/search)
                                                  └─ providers/stackExchange.ts  /2.3/similar, tagged=outsystems (no key needed)
```

- `shared/search.ts` is the **API contract** (types, `CATEGORIES`, `SOURCES`, `normalizeQuery`, length limits), imported by both server and client. Keep it free of runtime dependencies.
- `server/` is server-only and is never imported from `src/`, except `shared/`. API keys must never reach the browser.
- `src/` is organised by feature: `app/` (shell and providers), `components/` (shared UI), `features/search/`, `features/theme/`, `styles/` (tokens and global), `lib/`, `test/`.
- Data fetching uses TanStack Query (`useSearch`). URL state (`?q=`) lives in `useQueryParam` (`useSyncExternalStore` plus `pushState`).
- Styling uses CSS Modules plus design tokens in `src/styles/tokens.css`. Components use token variables only, never raw colours. Both themes are defined there (`[data-theme='light'|'dark']`).

### Response contract

`SearchResponse = { query, answer?, results: SearchResult[], sources: Record<SourceId, {state, message?}>, generatedAt }`. `state` is one of `ok | error | disabled | rate_limited`. A failing provider never fails the request; it is reported in `sources` and the UI shows a notice for it. Errors use `ApiError = { error: { code, message } }`, with no upstream details leaked.

### Caching and quota protection (free tiers)

| Layer               | Where                                | Behaviour                                                                         |
| ------------------- | ------------------------------------ | --------------------------------------------------------------------------------- |
| Query normalisation | `normalizeQuery` (client and server) | trim, collapse spaces, lowercase → one cache key per question                     |
| CDN                 | `server/handler.ts`                  | complete: `s-maxage=86400, stale-while-revalidate=604800`; partial: `s-maxage=60` |
| In-memory           | `server/cache.ts`                    | TTL + LRU, 1 h, only complete responses, per warm instance                        |
| Rate limit          | `server/rateLimit.ts`                | 30 requests a minute per IP, per instance (best-effort)                           |
| Browser             | `useSearch`                          | `staleTime` 10 min; no retry on 4xx                                               |

Free limits (checked Nov 2026): Tavily 1,000 credits/month with no card; YouTube 10,000 units/day (about 100 searches); Stack Exchange 300 requests/day per IP without a key, 10,000 with a free key. **Don't propose Google Custom Search JSON API**: it is closed to new customers.

## Rules and gotchas

- **Import extensions differ by folder.** In `api/`, `server/` and `shared/` (tsconfig.server.json, `module: nodenext`), relative imports **must end in `.js`** (for example `'./cache.js'`), or the Vercel Node ESM runtime fails. In `src/` (bundler resolution), imports have no extension.
- **Three tsconfig projects:** `tsconfig.app.json` (src + shared), `tsconfig.server.json` (api + server + shared), `tsconfig.node.json` (vite.config.ts). All are strict, with `noUncheckedIndexedAccess` and `erasableSyntaxOnly`: no enums, no constructor parameter properties.
- **Strict CSP** in `vercel.json`: `script-src 'self'; style-src 'self'`. So there are **no inline `<script>` tags and no `style={…}` attributes**; use CSS classes instead. Images are allowed only from `'self'` and `https://i.ytimg.com`. Any new external image host or API called from the browser must be added to the CSP.
- **Theme:** `public/theme-init.js` sets `data-theme` before React loads, to avoid a flash. Its storage key `osh-theme` must match `THEME_STORAGE_KEY` in `src/features/theme/themeContext.ts`.
- **Local API:** a Vite plugin in `vite.config.ts` mounts `/api/search` via `ssrLoadModule('/server/handler.ts')` and loads `TAVILY_*`, `YOUTUBE_*` and `STACKEXCHANGE_*` from `.env.local`. `vite preview` does **not** serve the API.
- **Tests:** Vitest with jsdom by default. Server test files start with `// @vitest-environment node`. Providers get `fetchFn` injected, so mock it (`server/test/helpers.ts`) and never call real APIs in tests. UI tests use `renderWithProviders` (`src/test/render.tsx`) and `vi.stubGlobal('fetch', …)`.
- **Lint:** oxlint (`.oxlintrc.json`) with the react, typescript, jsx-a11y, import, vitest and unicorn plugins. Component files export only components; put constants in separate files (for example `features/search/suggestions.ts`), because of react-refresh.
- **Line endings:** `.gitattributes` forces LF, because Prettier checks LF in CI.
- **Accessibility is a requirement:** keep the WAI-ARIA tabs pattern (`ResultTabs`: arrow keys, Home and End, roving tabindex), labelled controls, `ExternalLink` for outbound links (`noopener noreferrer`), visible focus, and support for `prefers-reduced-motion`.
- **Branding:** the app is an independent community tool. Don't use the OutSystems logo, and keep the "not affiliated" footer disclaimer.
- **Author credit (owner's exact wording, keep it):** the last footer line in `src/components/Footer.tsx` reads "Made by **Ricardo Pereira** with my coworker **Claude Code**". The name links to the owner's LinkedIn profile, `https://www.linkedin.com/in/ricardo-pereira-03385914a/` (constant `AUTHOR_PROFILE_URL`, opened through `ExternalLink`). Don't add titles such as "MVP"; the owner asked for that to be removed. Styling: `.credit` and `.authorLink` in `Footer.module.css`, accent colour, underlined link.

## Environment variables

Set these in `.env.local` locally (gitignored) and in Vercel → Project → Settings → Environment Variables. They are read only in `server/config.ts`.

| Variable            | Required             | Notes                                               |
| ------------------- | -------------------- | --------------------------------------------------- |
| `TAVILY_API_KEY`    | yes, for web results | https://app.tavily.com                              |
| `YOUTUBE_API_KEY`   | yes, for videos      | Google Cloud → enable YouTube Data API v3 → API key |
| `STACKEXCHANGE_KEY` | optional             | raises the Stack Overflow quota                     |

If a key is missing, that source reports `disabled`; the app still works.

## Development environment (owner's machine)

- Windows 11, PowerShell. Project path: `C:\Users\Ricar\source\repos\OutSystems-Online-Helper`.
- Node.js 26 and the GitHub CLI were installed with winget. In shells that started before the install, refresh PATH first: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`. `gh` is at `C:\Program Files\GitHub CLI\gh.exe`.
- GitHub account `rmlp1983` is logged in to `gh` (HTTPS, `gh auth setup-git` done).
- In PowerShell, pass multi-line commit messages with `git commit -F <file>`. A here-string after `-F -` does not work.
- Commits made by Claude end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Status (2026-11-30)

- Done: full app, 49 passing tests, CI green on GitHub, `vercel.json` with security headers, README, author credit in the footer with a LinkedIn link.
- Checked locally: the dev server returned live Stack Overflow results with no keys; Tavily and YouTube showed as `disabled`.
- **Pending (owner):** create the Tavily and YouTube keys, import the repo in Vercel, add the env vars, deploy. The first Vercel deploy is the first test of the function on the Vercel runtime; check `/api/search?q=aggregates` afterwards.
- Known follow-up: CI warns that `actions/checkout@v4` and `actions/setup-node@v4` target the deprecated Node 20. Bump them to the current major versions.
