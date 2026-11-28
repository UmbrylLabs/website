# UMBRYL Ecosystem Website (`UmbrylLabs/website`)

Multi-division website for **UMBRYL**, deployed from a single Cloudflare Pages project and routing all four brand domains cleanly:

| Domain | Path Fallback | Division | Focus |
|---|---|---|---|
| `umbryl.com` / `www.umbryl.com` | `/` | **UMBRYL Core** | Ecosystem overview, operating standard, early access dispatch |
| `labs.umbryl.com` | `/labs/` | **UMBRYL Labs** | Physical products, robotics platforms, CNC hardware R&D |
| `studio.umbryl.com` | `/studio/` | **UMBRYL Studio** | Software, original games, real-time 3D web platforms, companion tools |
| `store.umbryl.com` | `/store/` | **UMBRYL Store** | Direct storefront with live search, filtering, spec modal, and reserve bag |

## How Subdomain Routing Works

`functions/_middleware.js` is a Cloudflare Pages Function that inspects the incoming `Host` header:

- Requests to `labs.umbryl.com`, `studio.umbryl.com`, and `store.umbryl.com` are transparently rewritten to `/labs/*`, `/studio/*`, and `/store/*`.
- Shared static assets (`/styles/`, `/scripts/`, `/assets/`, `/favicon.ico`, `/umbryl-symbol.png`) resolve directly from the root across every subdomain.
- Direct paths (`umbryl.com/labs/`, `umbryl.com/studio/`, `umbryl.com/store/`) also work out of the box — including on `*.pages.dev` preview URLs and local dev servers.

## Activating Subdomains in Cloudflare Pages (30-Second Setup)

Because DNS custom domains live in your Cloudflare account rather than Git:

1. Open **Cloudflare Dashboard → Workers & Pages → your UMBRYL website project → Custom domains**.
2. Click **Set up a custom domain** and add each of:
   - `labs.umbryl.com`
   - `studio.umbryl.com`
   - `store.umbryl.com`
   *(Cloudflare automatically creates the CNAME DNS records and TLS certificates for `umbryl.com`.)*
3. Once those three domains show **Active**, open `scripts/umbryl.js` and change:
   ```js
   const PREFER_SUBDOMAINS = true;
   ```
   so navigation links on `umbryl.com` also jump directly to the subdomain URLs (visitors arriving directly on any subdomain already receive full cross-subdomain links automatically).

## Local Preview

```bash
python3 -m http.server 8080
```
Then visit `/`, `/labs/`, `/studio/`, and `/store/`.
