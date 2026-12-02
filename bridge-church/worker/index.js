/**
 * Serves the built site at https://johnshawler.com/bridge from this public GitHub repository.
 *
 * The built files live in bridge-church/published/. SITE_REF pins them to one commit, so the
 * live site only changes when SITE_REF is updated and the Worker is redeployed. Files are
 * cached at Cloudflare's edge, so GitHub is only asked once per file per commit.
 */
const REPO = 'https://raw.githubusercontent.com/johnshawler/thai-fusion';
const FOLDER = 'bridge-church/published';
const PREFIX = '/bridge';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

const notFound = () => new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const url = new URL(request.url);
    if (url.pathname === PREFIX) return Response.redirect(`${url.origin}${PREFIX}/${url.search}`, 308);

    let path = url.pathname.slice(PREFIX.length);
    if (path.endsWith('/')) path += 'index.html';
    if (!/^\/[\w.\-/]+$/.test(path) || path.includes('..')) return notFound();
    const type = TYPES[path.slice(path.lastIndexOf('.'))];
    if (!type) return notFound();

    const upstream = await fetch(`${REPO}/${env.SITE_REF}/${FOLDER}${path}`, {
      // Content at a commit never changes, so the edge can keep it for a year.
      cf: { cacheEverything: true, cacheTtl: 31536000 },
    });
    if (!upstream.ok) return upstream.status === 404 ? notFound() : new Response('Upstream error', { status: 502 });

    // Build files have content hashes in their names; the page and images may change on redeploy.
    const immutable = path.startsWith('/assets/');
    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      headers: {
        'Content-Type': type,
        'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    });
  },
};
