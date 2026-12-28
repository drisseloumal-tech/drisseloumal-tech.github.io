#!/usr/bin/env node
/**
 * Generate static GitHub Pages files from links.json.
 * Add a route to links.json, then run: node generate.mjs
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeJs(value) {
  return JSON.stringify(String(value));
}

function redirectPage(slug, route) {
  const dest = route.url;
  const title = route.title || slug;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta http-equiv="refresh" content="0; url=${escapeHtml(dest)}">
  <link rel="canonical" href="${escapeHtml(dest)}">
  <title>Redirecting to ${escapeHtml(title)}</title>
  <script>
    (function () {
      var dest = ${escapeJs(dest)};
      var search = window.location.search;
      if (search && search.length > 1) {
        dest += (dest.indexOf("?") === -1 ? "?" : "&") + search.slice(1);
      }
      var meta = document.querySelector('meta[http-equiv="refresh"]');
      if (meta) meta.setAttribute("content", "0; url=" + dest);
      window.location.replace(dest);
    })();
  </script>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; line-height: 1.5; color: #1a1a1a; }
    a { color: #0b57d0; }
  </style>
</head>
<body>
  <p>Redirecting to <a id="fallback" rel="sponsored noopener noreferrer" href="${escapeHtml(dest)}">${escapeHtml(title)}</a>.</p>
  <script>
    (function () {
      var dest = ${escapeJs(dest)};
      var search = window.location.search;
      if (search && search.length > 1) {
        dest += (dest.indexOf("?") === -1 ? "?" : "&") + search.slice(1);
      }
      var link = document.getElementById("fallback");
      if (link) link.href = dest;
    })();
  </script>
</body>
</html>
`;
}

function indexPage(data) {
  const site = data.site;
  const routes = data.routes;
  const hubs = [];
  const offers = [];

  for (const [slug, route] of Object.entries(routes)) {
    const item = { slug, ...route };
    if (route.group === "offers") offers.push(item);
    else hubs.push(item);
  }

  const renderList = (items) =>
    items
      .map(
        (item) => `        <li>
          <a href="/${escapeHtml(item.slug)}/">${escapeHtml(item.title)}</a>
        </li>`
      )
      .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(site.tagline)}">
  <title>${escapeHtml(site.title)}</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f6f4ef;
      --card: #ffffff;
      --text: #1c1917;
      --muted: #57534e;
      --line: #e7e5e4;
      --accent: #1d4ed8;
      --accent-soft: #eff6ff;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body {
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      min-height: 100vh;
    }
    main {
      width: min(40rem, calc(100% - 2rem));
      margin: 0 auto;
      padding: 2.5rem 0 3rem;
    }
    header { margin-bottom: 1.75rem; }
    h1 {
      font-size: clamp(1.75rem, 5vw, 2.25rem);
      letter-spacing: -0.03em;
      margin: 0 0 0.35rem;
    }
    .tagline { margin: 0; color: var(--muted); }
    section {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 1rem;
      padding: 1rem 1rem 0.5rem;
      margin-bottom: 1rem;
    }
    h2 {
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin: 0.25rem 0.5rem 0.5rem;
    }
    ul { list-style: none; margin: 0; padding: 0; }
    li { margin: 0; }
    a {
      display: block;
      padding: 0.9rem 0.75rem;
      margin-bottom: 0.4rem;
      border-radius: 0.75rem;
      color: var(--text);
      text-decoration: none;
      font-weight: 600;
      background: var(--accent-soft);
    }
    a:hover, a:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }
    footer {
      color: var(--muted);
      font-size: 0.9rem;
      padding: 0.5rem 0.25rem 0;
    }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${escapeHtml(site.name)}</h1>
      <p class="tagline">${escapeHtml(site.tagline)}</p>
    </header>
    <section>
      <h2>Hubs</h2>
      <ul>
${renderList(hubs)}
      </ul>
    </section>
    <section>
      <h2>Featured offers</h2>
      <ul>
${renderList(offers)}
      </ul>
    </section>
    <footer>
      <p>${escapeHtml(site.disclosure)}</p>
    </footer>
  </main>
</body>
</html>
`;
}

function notFoundPage(data) {
  const map = {};
  for (const [slug, route] of Object.entries(data.routes)) {
    map[slug.toLowerCase()] = route.url;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta http-equiv="refresh" content="0; url=/">
  <title>Redirecting…</title>
  <script>
    (function () {
      var routes = ${JSON.stringify(map)};

      function withSearch(dest, search) {
        if (!search || search === "?") return dest;
        var query = search.charAt(0) === "?" ? search.slice(1) : search;
        if (!query) return dest;
        return dest + (dest.indexOf("?") === -1 ? "?" : "&") + query;
      }

      function slugFromPath(pathname) {
        var path = pathname || "/";
        try { path = decodeURIComponent(path); } catch (e) {}
        path = path.replace(/\\/index\\.html$/i, "");
        var parts = path.split("/").filter(Boolean);
        if (parts.length !== 1) return "";
        return parts[0].toLowerCase();
      }

      var slug = slugFromPath(window.location.pathname);
      var dest = (slug && routes[slug]) ? routes[slug] : "/";
      dest = withSearch(dest, window.location.search);

      var meta = document.querySelector('meta[http-equiv="refresh"]');
      if (meta) meta.setAttribute("content", "0; url=" + dest);
      window.location.replace(dest);
    })();
  </script>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; line-height: 1.5; color: #1a1a1a; }
    a { color: #0b57d0; }
  </style>
</head>
<body>
  <p>Redirecting… <a id="fallback" href="/">Continue to the link directory</a>.</p>
  <script>
    (function () {
      var routes = ${JSON.stringify(map)};
      var path = window.location.pathname || "/";
      try { path = decodeURIComponent(path); } catch (e) {}
      path = path.replace(/\\/index\\.html$/i, "");
      var parts = path.split("/").filter(Boolean);
      var slug = parts.length === 1 ? parts[0].toLowerCase() : "";
      var dest = (slug && routes[slug]) ? routes[slug] : "/";
      var search = window.location.search;
      if (search && search.length > 1) {
        dest += (dest.indexOf("?") === -1 ? "?" : "&") + search.slice(1);
      }
      var link = document.getElementById("fallback");
      if (link) {
        link.href = dest;
        link.rel = dest === "/" || dest.indexOf("/?") === 0 ? "" : "sponsored noopener noreferrer";
      }
    })();
  </script>
</body>
</html>
`;
}

const raw = await readFile(join(root, "links.json"), "utf8");
const data = JSON.parse(raw);

if (!data.routes || typeof data.routes !== "object") {
  throw new Error("links.json must include a routes object");
}

await writeFile(join(root, "index.html"), indexPage(data));
await writeFile(join(root, "404.html"), notFoundPage(data));

const keep = new Set(Object.keys(data.routes));

for (const [slug, route] of Object.entries(data.routes)) {
  if (!route || typeof route.url !== "string") {
    throw new Error(`Route "${slug}" is missing a url`);
  }
  const dir = join(root, slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), redirectPage(slug, route));
}

for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith(".") || keep.has(entry.name)) {
    continue;
  }
  const dir = join(root, entry.name);
  const files = await readdir(dir);
  if (files.length === 1 && files[0] === "index.html") {
    await rm(dir, { recursive: true });
  }
}

console.log(`Generated index.html, 404.html, and ${keep.size} redirect pages.`);
