# Writing blog posts

Create one Markdown file per article in `src/content/blog/`. Use a lowercase,
kebab-case filename such as `designing-a-rate-limiter.md`. The filename becomes
the article URL under `/blog/`.

Every article needs a title, summary, publication date, and one category:

```md
---
title: Designing a Rate Limiter
description: A practical design for a distributed rate-limiting service.
pubDate: 2026-12-30
category: system-design
image: /images/blog/rate-limiter.png
imageAlt: Rate limiter request flow
draft: false
---

## Context

Write the article using Markdown.

![Rate limiter request flow](./images/rate-limiter-flow.png)
```

Allowed categories are `lld`, `hld`, `agentic-ai`, and `system-design`. Posts
with `draft: true` are excluded from the generated listing and article routes.
The `image` field is an optional public image path or external URL used for
cards and social metadata. Place local cover images in `public/images/blog/`.
For inline Markdown images, place the files in `src/content/blog/images/` and
link to them relative to the article file, as shown above. Provide descriptive
alt text for non-decorative images.

Run `npm run check` or `npm run build` after editing content. Astro validates
frontmatter and renders static category listings and article pages at build
time.
