# Portfolio and Tech Blog Project Overview

A personal engineering portfolio and Markdown-powered technical blog built as
one static Astro site. The portfolio preserves its React-based profile,
projects, experience, GitHub data, and theme controls. The blog publishes
articles about low-level design (LLD), high-level design (HLD), Agentic AI, and
System Design.

## Features

- Browser-rendered React portfolio mounted as an Astro island, with GitHub
  profile and repository data loaded in the browser.
- Static Markdown blog listings and article routes powered by Astro content
  collections.
- Topic navigation shared across the portfolio and blog, with a visible
  **View Blog** link and **Back to Portfolio** link.
- Responsive layouts, theme selection, SEO/Open Graph metadata, analytics, and
  installable PWA support.
- GitHub Pages deployment using the existing `gh-pages` workflow.

## Technology

- Astro 7 with `@astrojs/react`
- React 19, TypeScript, Tailwind CSS 4, and daisyUI
- Astro Content Collections and Markdown
- GitHub REST API for public profile and repository data
- `@vite-pwa/astro` for the PWA manifest and service worker

## Project structure

```text
.
├── public/                    # Static files and blog images
├── src/
│   ├── components/            # React portfolio cards and controls
│   ├── content/
│   │   └── blog/              # Markdown articles
│   ├── layouts/
│   │   ├── BaseLayout.astro   # Shared metadata, theme, analytics, and PWA
│   │   └── BlogLayout.astro   # Blog navigation and responsive shell
│   ├── pages/
│   │   ├── index.astro        # Portfolio homepage
│   │   └── blog/
│   │       ├── index.astro    # Topic listings
│   │       └── [slug].astro   # Individual articles
│   ├── content.config.ts      # Blog schema and content collection
│   └── assets/                # Shared Tailwind and daisyUI styles
├── docs/
│   ├── architecture.md
│   ├── blog-content.md
│   └── project-overview.md
├── astro.config.ts
└── gitprofile.config.ts       # Portfolio profile, theme, SEO, and integrations
```

## Requirements

- Node.js 22.23.4 or newer (required by the current Astro and PWA integrations)
- npm

## Run locally

From the project root:

```powershell
npm ci
npm run dev
```

Open the Local URL printed by Astro. This project uses `/rmishra96/` as its
GitHub Pages base path, so the development URL may include that path, for
example `http://localhost:4321/rmishra96/`.

## Write a blog post

Add a `.md` file under `src/content/blog/`. The filename becomes the post slug.
Each post requires `title`, `description`, `pubDate`, and a `category` value of
`lld`, `hld`, `agentic-ai`, or `system-design`. An optional `draft: true`
frontmatter value hides a post from the published site.

See [blog-content.md](./blog-content.md) for the frontmatter template, image
guidance, and validation steps.

## Check, build, and preview

```powershell
npm run check
npm run build
npm run preview
```

`npm run build` checks the Astro project and creates the static site in `dist/`.
The generated site includes the `/rmishra96/` base path used by GitHub Pages.

## Deploy to GitHub Pages

The existing deployment uses the `gh-pages` package. Ensure the repository's
Pages settings publish from the `gh-pages` branch, then run:

```powershell
npm run deploy
```

The `predeploy` script runs the production build before publishing `dist/`.
The `public/.nojekyll` marker ensures GitHub Pages preserves Astro's
underscore-prefixed assets when it builds the `gh-pages` branch.
The deployed URL is `https://rmishra96.github.io/rmishra96/`.

## Configuration and environment

There are no required environment variables. Edit `gitprofile.config.ts` to
change the profile, projects, theme, SEO metadata, Google Analytics ID, PWA
settings, and GitHub Pages base path. The portfolio requests public profile and
repository data from the GitHub REST API in the visitor's browser; it does not
require a GitHub token. Analytics IDs configured in the file are public client
configuration, not secrets.
