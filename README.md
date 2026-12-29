# Run the project locally

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Start the development server

From the project root, run:

```powershell
npm ci
npm run dev
```

Open the **Local** URL printed by Vite in the terminal (usually `http://localhost:5173/`). The project uses `/rmishra96/` as its configured base path; if the root URL does not load, try `http://localhost:5173/rmishra96/`.

Press `Ctrl+C` in the terminal to stop the server.

## Build and preview

Create a production build and serve it locally:

```powershell
npm run build
npm run preview
```

Open the **Local** URL printed by the preview server. The build output is written to `dist/`.

## Customize the portfolio

Edit `gitprofile.config.ts` to change the GitHub username, projects, profile details, theme, and other portfolio content. The page loads profile and repository information from the GitHub API, so local development needs an internet connection and is subject to GitHub's unauthenticated API rate limits.
