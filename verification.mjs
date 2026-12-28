// Preserve the original Search Console owner across the domain move.
const files = new Set(['googlec016399bb48bd707.html', 'googlef316c0c8b3d0466c.html']);
const canonical = 'viterbi-ink.app';
const previous = 'viterbi.aeliasz.com';
const aliases = new Set([previous, 'viterbi.eliascorp.org', 'www.' + canonical]);

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if ((url.hostname === previous || url.hostname === canonical) &&
        url.protocol === 'https:' && files.has(url.pathname.slice(1)) &&
        (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(request.method === 'HEAD' ? null : 'google-site-verification: ' + url.pathname.slice(1), {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex',
        },
      });
    }
    if (aliases.has(url.hostname) || (url.hostname === canonical && url.protocol !== 'https:')) {
      url.protocol = 'https:';
      url.host = canonical;
      url.port = '';
      if (/^\/vector-handwriting(?:\.html|\/)?$/.test(url.pathname)) {
        url.pathname = '/handwritten-notes-android';
      }
      if (url.pathname === '/index.html') url.pathname = '/';
      if (url.pathname === '/privacy.html') url.pathname = '/privacy';
      return Response.redirect(url.href, 301);
    }
    return env.ASSETS.fetch(request);
  },
};
