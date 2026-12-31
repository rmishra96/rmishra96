# Technical architecture

The portfolio and technical blog are delivered by one static Astro application.
Astro owns page routing, HTML rendering, static generation, shared metadata, and
the PWA integration. The portfolio remains a React application hydrated as an
Astro island so its interactive theme controls and GitHub data loading continue
to work.

## Project structure

```text
astro.config.ts               Astro, React, PWA, site, and base configuration
gitprofile.config.ts          Portfolio content and feature configuration
public/                       Static assets and blog images
src/
  assets/index.css            Tailwind 4 and daisyUI theme definitions
  components/                 Existing React portfolio cards and controls
  content.config.ts          Typed Markdown blog collection
  content/blog/               Source Markdown articles
  layouts/
    BaseLayout.astro          SEO, icons, theme initialization, analytics, PWA
    BlogLayout.astro          Responsive topic navigation and blog shell
  pages/
    index.astro               Portfolio homepage and React island
    blog/index.astro          Static topic-based article listing
    blog/[slug].astro         Static article routes
  services/github-api/        Browser-side GitHub API cache and rate limits
  utils/                      Theme, configuration, and image URL helpers
```

## Routing and rendering

Astro generates the portfolio at `/` and the blog index at `/blog/`. Each
published Markdown file in `src/content/blog/` becomes `/blog/<filename>/`.
The collection schema validates title, description, date, category, image
metadata, and draft status before a production build. Draft posts are filtered
out of the index and static article routes.

The portfolio page mounts `GitProfile` as a client-only React island, matching
the original browser-rendered portfolio and its use of browser APIs. After
mounting, the component sanitizes `gitprofile.config.ts`, loads GitHub profile
and repository data, and renders the existing portfolio cards. GitHub API
requests use the existing browser-side deduplication, session cache, and
rate-limit handling in `src/services/github-api/`.

Blog Markdown and its metadata are loaded at build time through Astro Content
Collections and rendered into static HTML. Static article pages use a shared
layout; local images live under `public/images/blog/`, while absolute external
image URLs remain supported.

## Components and layouts

- React components in `src/components/` preserve portfolio interactions and
  visual components.
- `BaseLayout.astro` provides document metadata, Open Graph tags, canonical
  URLs, theme initialization, configured analytics, and PWA registration.
- `BlogLayout.astro` provides accessible topic navigation, responsive layout,
  and the Back to Portfolio link for blog index and article pages.
- Astro pages compose these layouts and pass the site base path to internal
  links, preserving the GitHub Pages project-site URL.

## Build and deployment

`npm run check` runs Astro's diagnostics and type checks. `npm run build` runs
the checks and generates the static site under `dist/`. `astro.config.ts`
configures the site URL and `/rmishra96/` base path. The PWA integration
generates the manifest and service worker when enabled in the portfolio
configuration.

`npm run deploy` runs the production build and publishes `dist/` to the
`gh-pages` branch with `gh-pages`. GitHub Pages must be configured to serve
that branch. The `public/.nojekyll` marker prevents Jekyll from dropping
Astro's underscore-prefixed assets. No server-side runtime or database is
required.

## Performance, accessibility, and SEO

- Portfolio interactivity is limited to one client-only React island; blog
  pages are pre-rendered and require no client-side framework hydration.
- Shared portfolio metadata is present in the generated HTML; portfolio card
  content is rendered after the React island mounts.
- Content is statically generated, images are lazy-loaded in listings, and
  article cover images receive high fetch priority.
- Semantic navigation, headings, landmarks, descriptive image alt text, and
  visible keyboard-focusable links support accessible navigation.
- Shared metadata includes page descriptions, canonical URLs, Open Graph and
  Twitter tags, and article-specific titles and descriptions.
- The PWA service worker supports offline caching and automatic updates.
- The browser calls GitHub's unauthenticated public API; no access token is
  embedded in the application.

## Architecture diagram

The Mermaid source is in [architecture.mmd](./architecture.mmd).

```mermaid
flowchart TD
  Config["gitprofile.config.ts"] --> AstroConfig["astro.config.ts"]
  AstroConfig --> Astro["Astro build and router"]
  Astro --> PortfolioPage["src/pages/index.astro"]
  PortfolioPage --> GitProfile["GitProfile React island"]
  GitProfile --> Cards["Portfolio React components"]
  GitProfile --> Api["GitHub API service"]
  Api --> Github["GitHub REST API"]
  Api <--> Session["sessionStorage cache and rate limits"]
  Astro --> BlogIndex["src/pages/blog/index.astro"]
  Astro --> BlogPost["src/pages/blog/[slug].astro"]
  BlogIndex --> Collection["Astro blog collection"]
  BlogPost --> Collection
  Collection --> Markdown["src/content/blog/*.md"]
  Astro --> Layouts["BaseLayout and BlogLayout"]
  Layouts --> Theme["Theme initialization"]
  Layouts --> Analytics["Configured analytics"]
  Layouts --> PWA["PWA manifest and service worker"]
  Astro --> Dist["Generated dist/"]
  Dist --> Pages["GitHub Pages via gh-pages"]
```
