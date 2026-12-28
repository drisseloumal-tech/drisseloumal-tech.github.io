# drisseloumal-tech.github.io

Static GitHub Pages short-link router and link directory for Zakaria.

- `/` — branded link directory
- `/<slug>/` — instant redirect to the verified destination
- `links.json` — single source of truth for every route
- `404.html` — case-insensitive slug fallback that preserves query parameters

## Add a route

1. Add the slug, title, destination URL, and group (`hubs` or `offers`) to `links.json`.
2. Run `node generate.mjs`.
3. Commit the updated `links.json` plus the generated HTML files.

`.nojekyll` keeps GitHub Pages from running a Jekyll build.
