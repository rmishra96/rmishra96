# Architecture overview

This project is a client-side React and Vite portfolio. It has no application
server or database: the browser renders the UI and requests public profile and
repository data directly from the GitHub REST API.

## Runtime flow

1. Vite serves `index.html` and mounts the React application from
   [`src/main.tsx`](../src/main.tsx).
2. The entry point imports [`gitprofile.config.ts`](../gitprofile.config.ts)
   and passes that configuration to `GitProfile`.
3. `GitProfile` sanitizes the configuration, initializes the theme, loads the
   GitHub profile and repositories, then supplies data to the page components.
4. GitHub GET requests go through
   [`src/services/github-api/`](../src/services/github-api/). That service
   deduplicates concurrent identical requests, caches successful responses for
   five minutes in memory and `sessionStorage`, and tracks rate-limit headers.
   When the recorded quota is exhausted, it avoids further requests until the
   reset time.
5. Repository data feeds both the project cards (grouped by creation year) and
   the Tech Stack (repository languages combined with configured skills).
   Other components render profile details, experience, education,
   certifications, publications, external projects, and blog content.

The cache and rate-limit state are scoped to the current browser tab. They are
not shared between visitors or browser sessions. GitHub API calls are
unauthenticated; no GitHub token is stored in the frontend.

## Build and deployment

`vite.config.ts` configures React, injects page metadata and theme initialization
into the HTML, and enables the PWA plugin when configured. Tailwind styles are
processed through the PostCSS configuration.

`npm run build` type-checks the project and writes the generated site to
`dist/`. `npm run deploy` publishes that build using `gh-pages`. The generated
`dist/` output is ignored by Git; the source assets remain in the repository.

## Component diagram

The standalone Mermaid source is in
[`architecture.mmd`](./architecture.mmd).

```mermaid
flowchart LR
  HTML["index.html"] --> Main["src/main.tsx"]
  Config["gitprofile.config.ts"] --> Main
  Main --> Profile["GitProfile component"]
  Profile --> Utils["Configuration and theme utilities"]
  Profile --> Api["GitHub API service"]
  Api --> Github["GitHub REST API"]
  Api <--> Session["sessionStorage<br/>response cache and rate-limit state"]
  Profile --> Components["Portfolio card components"]
  Utils --> ThemeStorage["localStorage<br/>selected theme"]
  Vite["Vite config and plugins"] --> Dist["Generated dist/"]
  Dist --> Pages["GitHub Pages via gh-pages"]
```
