/**
 * Cloudflare Pages Functions Middleware
 * Routes UMBRYL division subdomains cleanly from this single repository:
 *   - labs.umbryl.com   -> /labs/*
 *   - studio.umbryl.com -> /studio/*
 *   - store.umbryl.com  -> /store/*
 *   - umbryl.com / www.umbryl.com -> root hub (and direct /labs/, /studio/, /store/ fallbacks)
 */

const SUBDOMAIN_MAP = {
  "labs.umbryl.com": "/labs",
  "www.labs.umbryl.com": "/labs",
  "studio.umbryl.com": "/studio",
  "www.studio.umbryl.com": "/studio",
  "store.umbryl.com": "/store",
  "www.store.umbryl.com": "/store",
};

const SHARED_PREFIXES = [
  "/styles/",
  "/scripts/",
  "/assets/",
  "/favicon.ico",
  "/umbryl-symbol.png",
  "/robots.txt",
  "/sitemap.xml",
];

function isSharedAsset(pathname) {
  return SHARED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();
  const basePath = SUBDOMAIN_MAP[host];

  // Primary domain, *.pages.dev previews, or localhost: serve static paths directly.
  if (!basePath) {
    return context.next();
  }

  // Let shared stylesheets, scripts, images, and icons resolve from the root.
  if (isSharedAsset(url.pathname)) {
    return context.next();
  }

  // Prevent double-prefixing if someone requests labs.umbryl.com/labs/
  const normalizedPath =
    url.pathname === basePath || url.pathname.startsWith(`${basePath}/`)
      ? url.pathname
      : `${basePath}${url.pathname === "/" ? "/" : url.pathname}`;

  const rewrittenUrl = new URL(normalizedPath + url.search, url.origin);
  const assetRequest = new Request(rewrittenUrl.toString(), context.request);
  let response = await context.env.ASSETS.fetch(assetRequest);

  // Fall back to branded 404 page if the requested subpath does not exist.
  if (response.status === 404) {
    const notFoundUrl = new URL("/404.html", url.origin);
    const notFoundRes = await context.env.ASSETS.fetch(new Request(notFoundUrl.toString()));
    response = new Response(notFoundRes.body, {
      status: 404,
      headers: notFoundRes.headers,
    });
  } else {
    response = new Response(response.body, response);
  }

  response.headers.set("Vary", "Host");
  return response;
}
